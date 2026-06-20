import express from "express";
import path from "path";
import Database from "better-sqlite3";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Initialize SQLite database (support custom storage directory, e.g., Render Persistent Disk)
  const dbPath = process.env.DATABASE_PATH || "database.db";
  const db = new Database(dbPath);
  
  // Create tables if they do not exist
  db.prepare(`
    CREATE TABLE IF NOT EXISTS system_state (
      id TEXT PRIMARY KEY,
      data TEXT,
      updated_at TEXT
    )
  `).run();

  app.use(express.json({ limit: "50mb" }));

  // API Routes
  app.get("/api/state", (req, res) => {
    try {
      const row = db.prepare("SELECT data FROM system_state WHERE id = ?").get("mapState") as { data: string } | undefined;
      if (row) {
        res.json(JSON.parse(row.data));
      } else {
        res.status(404).json({ error: "No state saved yet" });
      }
    } catch (err: any) {
      console.error("Error reading state:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/state", (req, res) => {
    try {
      const dataStr = JSON.stringify(req.body);
      db.prepare(`
        INSERT INTO system_state (id, data, updated_at)
        VALUES ('mapState', ?, ?)
        ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
      `).run(dataStr, new Date().toISOString());
      res.json({ success: true, message: "Saved state successfully" });
    } catch (err: any) {
      console.error("Error saving state:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Proxy route to automate login in the browser iframe
  app.get("/api/ssc-portal", async (req, res) => {
    try {
      const username = String(req.query.username || "");
      const password = String(req.query.password || "");
      
      const portalUrl = "https://sreemangal.sscuit.com/user_module/";
      const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
      
      const response = await fetch(portalUrl, {
        headers: {
          "User-Agent": userAgent,
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.5"
        }
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch portal target with status ${response.status}`);
      }
      
      let html = await response.text();
      
      const baseTag = `<base href="${portalUrl}" />`;
      
      const injectionScript = `
      <script>
      (function() {
        function autoFillAndSubmit() {
          const userInputs = document.querySelectorAll('input[type="text"], input[name*="user"], input[name*="name"], input[name*="login"], input[id*="user"]');
          const passInputs = document.querySelectorAll('input[type="password"], input[name*="pass"], input[name*="word"], input[id*="pass"]');
          const form = document.querySelector('form');
          
          let userField = null;
          let passField = null;
          
          for (let u of userInputs) {
            if (u.offsetWidth > 0 || u.offsetHeight > 0) {
              userField = u;
              break;
            }
          }
          if (!userField && userInputs.length > 0) userField = userInputs[0];
          
          for (let p of passInputs) {
            if (p.offsetWidth > 0 || p.offsetHeight > 0) {
              passField = p;
              break;
            }
          }
          if (!passField && passInputs.length > 0) passField = passInputs[0];
          
          if (userField && passField) {
            userField.value = ${JSON.stringify(username)};
            passField.value = ${JSON.stringify(password)};
            
            userField.dispatchEvent(new Event('input', { bubbles: true }));
            userField.dispatchEvent(new Event('change', { bubbles: true }));
            passField.dispatchEvent(new Event('input', { bubbles: true }));
            passField.dispatchEvent(new Event('change', { bubbles: true }));
            
            setTimeout(() => {
              if (form) {
                const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
                if (submitBtn) {
                  submitBtn.click();
                } else {
                  form.submit();
                }
              }
            }, 600);
          }
        }
        
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', autoFillAndSubmit);
        } else {
          autoFillAndSubmit();
        }
      })();
      </script>
      `;
      
      // Inject the base tag and the script into the document <head>
      if (html.toLowerCase().includes("<head>")) {
        html = html.replace(/<head>/i, `<head>${baseTag}${injectionScript}`);
      } else {
        html = baseTag + injectionScript + html;
      }
      
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(html);
    } catch (err: any) {
      console.error("Error ssc-portal proxy:", err);
      res.status(500).send(`
        <html>
          <body style="font-family: sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; background-color: #f8fafc; color: #475569; text-align: center; padding: 20px;">
            <div style="font-size: 40px; margin-bottom: 10px;">🔌</div>
            <h3>Could not load login gateway</h3>
            <p style="font-size: 12px; color: #64748b; max-width: 280px; line-height: 1.5; margin: 0 0 16px 0;">Please check your internet connection or use the external launch button above.</p>
            <a href="https://sreemangal.sscuit.com/user_module/" target="_blank" style="padding: 8px 16px; background-color: #4f46e5; color: white; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 600;">Open Direct Link</a>
          </body>
        </html>
      `);
    }
  });

  // Vite integration middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
