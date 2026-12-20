using System;
using System.Collections.Concurrent;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace KhamPhaTraiDat3D
{
    internal static class Program
    {
        private sealed class CachedAsset
        {
            public byte[] Data;
            public DateTime LastWriteUtc;
        }

        private static readonly ConcurrentDictionary<string, CachedAsset> FileCache =
            new ConcurrentDictionary<string, CachedAsset>(StringComparer.OrdinalIgnoreCase);

        private static readonly string[] AllowedExtensions = new string[]
        {
            ".html", ".css", ".js", ".json", ".geojson",
            ".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico",
            ".mp3", ".wav", ".woff", ".woff2", ".ttf"
        };

        private static readonly string[] BlockedPrefixes = new string[]
        {
            ".runtime\\", "scratch\\", "tests\\", "scripts\\",
            "muse_sync_2144_tasks\\", "output\\", "_antigravity_data\\",
            "tmp_card_html\\", "__pycache__\\"
        };

        private static string _rootDir;
        private static volatile bool _running = true;
        private static Process _ttsServerProc;
        private static bool _ownsTtsServer;

        [STAThread]
        private static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            _rootDir = EnsureTrailingSeparator(Path.GetFullPath(AppDomain.CurrentDomain.BaseDirectory));

            // 1. Tự động khởi chạy và chờ Máy chủ Giọng đọc AI (ai_tts_server.py trên cổng 8765)
            EnsureAiTtsServerRunning();
            WaitForTtsHealth(12000);

            int port = FindAvailablePort(58320);
            TcpListener listener = new TcpListener(IPAddress.Loopback, port);
            try
            {
                listener.Start();
            }
            catch
            {
                listener = new TcpListener(IPAddress.Loopback, 0);
                listener.Start();
                port = ((IPEndPoint)listener.LocalEndpoint).Port;
            }

            Thread serverThread = new Thread(() => AcceptLoop(listener))
            {
                IsBackground = true,
                Name = "LocalHttpServer"
            };
            serverThread.Start();

            string appUrl = string.Format("http://127.0.0.1:{0}/index.html?v={1}", port, DateTime.UtcNow.Ticks);

            // Tiền nạp các tệp dữ liệu lớn vào RAM để tăng tốc độ khởi tạo 3D
            ThreadPool.QueueUserWorkItem(_ => PreloadCriticalAssets());

            Process browserProc = LaunchAppWindow(appUrl);

            if (browserProc != null)
            {
                try
                {
                    browserProc.WaitForExit();
                }
                catch { }
            }
            else
            {
                Thread.Sleep(Timeout.Infinite);
            }

            ShutdownCleanup(listener);
        }

        private static void ShutdownCleanup(TcpListener listener)
        {
            _running = false;
            try { listener.Stop(); } catch { }

            if (_ownsTtsServer && _ttsServerProc != null)
            {
                try
                {
                    if (!_ttsServerProc.HasExited)
                    {
                        _ttsServerProc.Kill();
                        _ttsServerProc.WaitForExit(3000);
                    }
                }
                catch { }
                finally
                {
                    try { _ttsServerProc.Dispose(); } catch { }
                    _ttsServerProc = null;
                }
            }
        }

        private static string EnsureTrailingSeparator(string path)
        {
            if (string.IsNullOrEmpty(path)) return path;
            if (path.EndsWith(Path.DirectorySeparatorChar.ToString())) return path;
            return path + Path.DirectorySeparatorChar;
        }

        private static bool IsPortListening(int port)
        {
            try
            {
                using (TcpClient client = new TcpClient())
                {
                    IAsyncResult res = client.BeginConnect(IPAddress.Loopback, port, null, null);
                    bool success = res.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(350));
                    if (success && client.Connected)
                    {
                        client.EndConnect(res);
                        return true;
                    }
                }
            }
            catch { }
            return false;
        }

        private static bool IsTtsHealthOk()
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:8765/api/health");
                req.Timeout = 1200;
                req.ReadWriteTimeout = 1200;
                req.Method = "GET";
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                using (Stream s = resp.GetResponseStream())
                using (StreamReader sr = new StreamReader(s, Encoding.UTF8))
                {
                    if (resp.StatusCode != HttpStatusCode.OK) return false;
                    string body = sr.ReadToEnd();
                    return body != null && (body.Contains("\"ok\":true") || body.Contains("\"ok\": true"));
                }
            }
            catch
            {
                return false;
            }
        }

        private static void WaitForTtsHealth(int maxWaitMs)
        {
            if (IsTtsHealthOk()) return;
            Stopwatch sw = Stopwatch.StartNew();
            while (sw.ElapsedMilliseconds < maxWaitMs)
            {
                if (_ownsTtsServer && _ttsServerProc != null)
                {
                    try
                    {
                        if (_ttsServerProc.HasExited) return;
                    }
                    catch { }
                }
                Thread.Sleep(400);
                if (IsTtsHealthOk()) return;
            }
        }

        private static bool IsWindowsAppsStub(string exePath)
        {
            if (string.IsNullOrEmpty(exePath)) return true;
            return exePath.IndexOf("WindowsApps", StringComparison.OrdinalIgnoreCase) >= 0;
        }

        private static string ResolveRealPythonExe()
        {
            string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string[] preferred = new string[]
            {
                Path.Combine(localAppData, @"Programs\Python\Python312\python.exe"),
                Path.Combine(localAppData, @"Programs\Python\Python311\python.exe"),
                Path.Combine(localAppData, @"Programs\Python\Python310\python.exe"),
                Path.Combine(localAppData, @"Programs\Python\Python39\python.exe")
            };
            foreach (string p in preferred)
            {
                if (File.Exists(p) && !IsWindowsAppsStub(p)) return p;
            }

            string pathEnv = Environment.GetEnvironmentVariable("PATH") ?? "";
            string[] dirs = pathEnv.Split(';');
            foreach (string dir in dirs)
            {
                if (string.IsNullOrEmpty(dir)) continue;
                try
                {
                    string candidate = Path.Combine(dir.Trim(), "python.exe");
                    if (File.Exists(candidate) && !IsWindowsAppsStub(candidate)) return candidate;
                }
                catch { }
            }

            return null;
        }

        private static void EnsureAiTtsServerRunning()
        {
            if (IsTtsHealthOk() || IsPortListening(8765))
            {
                return;
            }

            string scriptPath = Path.Combine(_rootDir, "ai_tts_server.py");
            if (!File.Exists(scriptPath))
            {
                return;
            }

            string realPy = ResolveRealPythonExe();
            if (!string.IsNullOrEmpty(realPy))
            {
                try
                {
                    ProcessStartInfo psi = new ProcessStartInfo
                    {
                        FileName = realPy,
                        Arguments = "-X utf8 \"" + scriptPath + "\"",
                        WorkingDirectory = _rootDir,
                        CreateNoWindow = true,
                        UseShellExecute = false,
                        WindowStyle = ProcessWindowStyle.Hidden
                    };
                    _ttsServerProc = Process.Start(psi);
                    if (_ttsServerProc != null)
                    {
                        _ownsTtsServer = true;
                        return;
                    }
                }
                catch { }
            }

            // Fallback qua py launcher
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = "py",
                    Arguments = "-3 -X utf8 \"" + scriptPath + "\"",
                    WorkingDirectory = _rootDir,
                    CreateNoWindow = true,
                    UseShellExecute = false,
                    WindowStyle = ProcessWindowStyle.Hidden
                };
                _ttsServerProc = Process.Start(psi);
                if (_ttsServerProc != null)
                {
                    _ownsTtsServer = true;
                }
            }
            catch { }
        }

        private static void PreloadCriticalAssets()
        {
            string[] preloadFiles = new string[]
            {
                "index.html",
                "css/styles.css",
                "css/geography-lessons.css",
                "js/vendor/three.min.js",
                "js/vendor/globe.gl.min.js",
                "data/world_geojson.js",
                "data/countries_database.js",
                "data/cartoon_cards_database.js",
                "data/voice_text_overrides.js",
                "js/speech-text.js",
                "js/voice-narrator.js",
                "js/bilingual-gallery.js",
                "js/nano-banana-cartoon.js",
                "js/quiz-mode.js",
                "js/globe-app.js",
                "js/geography-lessons.js"
            };

            foreach (string rel in preloadFiles)
            {
                string full = Path.Combine(_rootDir, rel.Replace('/', Path.DirectorySeparatorChar));
                if (File.Exists(full))
                {
                    try
                    {
                        FileCache[full] = new CachedAsset
                        {
                            Data = File.ReadAllBytes(full),
                            LastWriteUtc = File.GetLastWriteTimeUtc(full)
                        };
                    }
                    catch { }
                }
            }
        }

        private static int FindAvailablePort(int preferredPort)
        {
            try
            {
                TcpListener test = new TcpListener(IPAddress.Loopback, preferredPort);
                test.Start();
                test.Stop();
                return preferredPort;
            }
            catch
            {
                TcpListener fallback = new TcpListener(IPAddress.Loopback, 0);
                fallback.Start();
                int port = ((IPEndPoint)fallback.LocalEndpoint).Port;
                fallback.Stop();
                return port;
            }
        }

        private static void AcceptLoop(TcpListener listener)
        {
            while (_running)
            {
                try
                {
                    TcpClient client = listener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(HandleClient, client);
                }
                catch
                {
                    if (!_running) break;
                }
            }
        }

        private static bool IsAllowedStaticPath(string fullPath)
        {
            if (!fullPath.StartsWith(_rootDir, StringComparison.OrdinalIgnoreCase))
            {
                return false;
            }

            string rel = fullPath.Substring(_rootDir.Length);
            if (string.IsNullOrEmpty(rel)) return false;

            string relLower = rel.ToLowerInvariant();
            if (relLower == "assets\\tts_config.json" || relLower.EndsWith("tts_config.json"))
            {
                return false;
            }

            foreach (string prefix in BlockedPrefixes)
            {
                if (relLower.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
                {
                    return false;
                }
            }

            // Chỉ cho phép index.html ở gốc hoặc file trong css/js/data/assets
            bool inAllowedRoot =
                string.Equals(relLower, "index.html", StringComparison.OrdinalIgnoreCase) ||
                relLower.StartsWith("css\\", StringComparison.OrdinalIgnoreCase) ||
                relLower.StartsWith("js\\", StringComparison.OrdinalIgnoreCase) ||
                relLower.StartsWith("data\\", StringComparison.OrdinalIgnoreCase) ||
                relLower.StartsWith("assets\\", StringComparison.OrdinalIgnoreCase);

            if (!inAllowedRoot) return false;

            string ext = (Path.GetExtension(fullPath) ?? "").ToLowerInvariant();
            foreach (string okExt in AllowedExtensions)
            {
                if (ext == okExt) return true;
            }
            return false;
        }

        private static void HandleClient(object state)
        {
            using (TcpClient client = (TcpClient)state)
            {
                client.NoDelay = true;
                client.ReceiveTimeout = 10000;
                client.SendTimeout = 15000;

                try
                {
                    using (NetworkStream stream = client.GetStream())
                    using (StreamReader reader = new StreamReader(stream, Encoding.UTF8, false, 4096, true))
                    {
                        string requestLine = reader.ReadLine();
                        if (string.IsNullOrEmpty(requestLine)) return;

                        string[] parts = requestLine.Split(' ');
                        if (parts.Length < 2) return;

                        string method = parts[0].ToUpperInvariant();
                        if (method != "GET" && method != "HEAD")
                        {
                            byte[] methodNotAllowed = Encoding.UTF8.GetBytes("405 Method Not Allowed");
                            WriteResponse(stream, "405 Method Not Allowed", "text/plain; charset=utf-8", methodNotAllowed, false);
                            return;
                        }

                        string rawPath = Uri.UnescapeDataString(parts[1]);
                        int qIdx = rawPath.IndexOf('?');
                        if (qIdx >= 0) rawPath = rawPath.Substring(0, qIdx);

                        if (rawPath == "/" || string.IsNullOrEmpty(rawPath))
                        {
                            rawPath = "/index.html";
                        }

                        string safeRelPath = rawPath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                        string fullPath = Path.GetFullPath(Path.Combine(_rootDir, safeRelPath));

                        if (!IsAllowedStaticPath(fullPath) || !File.Exists(fullPath))
                        {
                            byte[] notFound = Encoding.UTF8.GetBytes("404 Not Found");
                            WriteResponse(stream, "404 Not Found", "text/plain; charset=utf-8", notFound, method == "HEAD");
                            return;
                        }

                        DateTime lastWrite = File.GetLastWriteTimeUtc(fullPath);
                        CachedAsset cached;
                        byte[] body;
                        if (!FileCache.TryGetValue(fullPath, out cached) || cached == null || cached.LastWriteUtc != lastWrite)
                        {
                            body = File.ReadAllBytes(fullPath);
                            if (body.Length < 15 * 1024 * 1024)
                            {
                                FileCache[fullPath] = new CachedAsset
                                {
                                    Data = body,
                                    LastWriteUtc = lastWrite
                                };
                            }
                        }
                        else
                        {
                            body = cached.Data;
                        }

                        string mime = GetMimeType(Path.GetExtension(fullPath));
                        WriteResponse(stream, "200 OK", mime, body, method == "HEAD");
                    }
                }
                catch { }
            }
        }

        private static void WriteResponse(NetworkStream stream, string status, string contentType, byte[] body, bool headOnly)
        {
            StringBuilder sb = new StringBuilder();
            sb.AppendFormat("HTTP/1.1 {0}\r\n", status);
            sb.AppendFormat("Content-Type: {0}\r\n", contentType);
            sb.AppendFormat("Content-Length: {0}\r\n", body.Length);
            sb.Append("Access-Control-Allow-Origin: *\r\n");
            sb.Append("Cache-Control: no-store, no-cache, must-revalidate\r\n");
            sb.Append("Connection: close\r\n\r\n");

            byte[] headerBytes = Encoding.ASCII.GetBytes(sb.ToString());
            stream.Write(headerBytes, 0, headerBytes.Length);
            if (!headOnly && body.Length > 0)
            {
                stream.Write(body, 0, body.Length);
            }
            stream.Flush();
        }

        private static string GetMimeType(string ext)
        {
            switch ((ext ?? "").ToLowerInvariant())
            {
                case ".html":  return "text/html; charset=utf-8";
                case ".css":   return "text/css; charset=utf-8";
                case ".js":    return "application/javascript; charset=utf-8";
                case ".json":
                case ".geojson": return "application/json; charset=utf-8";
                case ".png":   return "image/png";
                case ".jpg":
                case ".jpeg":  return "image/jpeg";
                case ".webp":  return "image/webp";
                case ".svg":   return "image/svg+xml";
                case ".ico":   return "image/x-icon";
                case ".mp3":   return "audio/mpeg";
                case ".wav":   return "audio/wav";
                case ".woff":  return "font/woff";
                case ".woff2": return "font/woff2";
                case ".ttf":   return "font/ttf";
                default:       return "application/octet-stream";
            }
        }

        private static Process LaunchAppWindow(string url)
        {
            string[] candidates = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe")
            };

            string gpuFlags = string.Format(
                "--app=\"{0}\" --window-size=1460,920 --enable-gpu-rasterization --enable-zero-copy --ignore-gpu-blocklist --autoplay-policy=no-user-gesture-required",
                url
            );

            foreach (string exePath in candidates)
            {
                if (File.Exists(exePath))
                {
                    try
                    {
                        ProcessStartInfo psi = new ProcessStartInfo
                        {
                            FileName = exePath,
                            Arguments = gpuFlags,
                            UseShellExecute = false
                        };
                        return Process.Start(psi);
                    }
                    catch { }
                }
            }

            try
            {
                return Process.Start(new ProcessStartInfo
                {
                    FileName = url,
                    UseShellExecute = true
                });
            }
            catch
            {
                return null;
            }
        }
    }
}
