import dotenv from "dotenv";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import multer from "multer";
import fs from "fs";

// Load environment variables
dotenv.config();

// Import routes
import { supabase, supabaseAdmin } from "./database/supabase.ts";
import authRoutes from "./backend/routes/authRoutes.ts";
import schoolRoutes from "./backend/routes/schoolRoutes.ts";
import incidentRoutes from "./backend/routes/incidentRoutes.ts";
import statsRoutes from "./backend/routes/statsRoutes.ts";
import newsRoutes from "./backend/routes/newsRoutes.ts";
import documentRoutes from "./backend/routes/documentRoutes.ts";
import userRoutes from "./backend/routes/userRoutes.ts";
import settingsRoutes from "./backend/routes/settingsRoutes.ts";
import notificationRoutes from "./backend/routes/notificationRoutes.ts";

// Import middleware
import { errorHandler } from "./backend/middleware/errorHandler.ts";

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.memoryStorage();

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Invalid file type. Only JPEG, PNG, WEBP, and GIF are allowed."));
    }
    cb(null, true);
  }
});

async function startServer() {
  const app = express();
  const PORT = parseInt(process.env.PORT || "3000", 10);
  
  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));
  
  // Request Logging
  app.use((req, res, next) => {
    if (req.url.startsWith('/api')) {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    }
    next();
  });

  app.use("/uploads", express.static(uploadDir));

  // API Routes
  app.use("/api/auth", authRoutes);
  app.use("/api/schools", schoolRoutes);
  app.use("/api/incidents", incidentRoutes);
  app.use("/api/stats", statsRoutes);
  app.use("/api/news", newsRoutes);
  app.use("/api/documents", documentRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/notifications", notificationRoutes);

  // Initialize Supabase Buckets
  const initBuckets = async () => {
    try {
      const buckets = ['news', 'images', 'documents'];
      for (const b of buckets) {
        const { data: bucket, error: getError } = await supabaseAdmin.storage.getBucket(b);
        
        if (getError) {
          if (getError.message.includes('not found') || getError.message.includes('Bucket not found')) {
            console.log(`Bucket "${b}" not found, attempting to create...`);
            await supabaseAdmin.storage.createBucket(b, {
              public: true,
              fileSizeLimit: 10485760, // 10MB
              allowedMimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf']
            });
          }
        } else {
          // Ensure existing bucket is public
          if (!bucket.public) {
            await supabaseAdmin.storage.updateBucket(b, { public: true });
          }
        }
      }
    } catch (err) {
      console.error('Error during bucket initialization:', err);
    }
  };

  initBuckets();

  // Upload Route
  app.post("/api/upload", upload.single("image"), async (req, res) => {
    if (!req.file) {
      console.error("Upload failed: No file provided");
      return res.status(400).json({ success: false, message: "กรุณาเลือกไฟล์รูปภาพ" });
    }
    
    const file = req.file;
    const fileExt = path.extname(file.originalname) || '.jpg';
    const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${fileExt}`;
    
    try {
      const bucketName = req.body.bucket || "news";
      console.log(`Attempting to upload ${fileName} to Supabase bucket "${bucketName}"...`);

      // Upload to Supabase Storage
      const { data, error: uploadError } = await supabaseAdmin.storage
        .from(bucketName)
        .upload(fileName, file.buffer, {
          contentType: file.mimetype,
          upsert: true
        });

      if (uploadError) {
        console.warn(`Supabase upload to "${bucketName}" failed: ${uploadError.message}`);
        
        // FALLBACK: Save locally to /uploads directory
        console.log(`Switching to local storage fallback for ${fileName}...`);
        try {
          // Ensure directory exists (should already exist from startup)
          if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
          }

          const localPath = path.join(uploadDir, fileName);
          fs.writeFileSync(localPath, file.buffer);
          
          // Use relative path for better compatibility with proxies
          const localUrl = `/uploads/${fileName}`;
          
          console.log(`Local fallback successful for ${fileName}. URL: ${localUrl}`);
          
          return res.json({ 
            success: true, 
            imageUrl: localUrl,
            note: "Stored locally due to Supabase policy restrictions" 
          });
        } catch (localErr: any) {
          console.error(`Local fallback failed for ${fileName}:`, localErr);
          return res.status(500).json({ 
            success: false, 
            message: `ไม่สามารถบันทึกรูปภาพได้: ${uploadError.message}. และระบบสำรองขัดข้อง: ${localErr.message}` 
          });
        }
      }

      const { data: { publicUrl } } = supabaseAdmin.storage
        .from(bucketName)
        .getPublicUrl(fileName);

      console.log(`Upload successful. Public URL: ${publicUrl}`);
      res.json({ success: true, imageUrl: publicUrl });
    } catch (error: any) {
      console.error('Critical upload error:', error);
      res.status(500).json({ 
        success: false, 
        message: "เกิดข้อผิดพลาดในการเชื่อมต่อระบบจัดเก็บข้อมูล โปรดลองใหม่อีกครั้ง" 
      });
    }
  });

  app.get("/health", (req, res) => {
    res.send("ok");
  });

  app.get("/api/proxy-download", async (req, res) => {
    const { url, filename } = req.query;
    if (!url || typeof url !== 'string') return res.status(400).send("URL is required");
    
    try {
      let targetUrl = url;
      const headers: Record<string, string> = {};
      
      // Handle relative URLs (e.g. /uploads/...)
      if (targetUrl.startsWith('/')) {
        const protocol = req.protocol;
        const host = req.get('host');
        targetUrl = `${protocol}://${host}${targetUrl}`;
      }

      // Add Supabase headers if it's a Supabase URL
      const supabaseUrl = process.env.SUPABASE_URL || 'https://ufoqregfngqpwqifahon.supabase.co';
      if (targetUrl.startsWith(supabaseUrl)) {
        headers['apikey'] = process.env.SUPABASE_ANON_KEY || 'sb_publishable_1fRexdLmr4662TrZ5OWtaw_GejetdfI';
        headers['Authorization'] = `Bearer ${process.env.SUPABASE_ANON_KEY || 'sb_publishable_1fRexdLmr4662TrZ5OWtaw_GejetdfI'}`;
      }
      
      console.log(`Proxying download for: ${targetUrl}`);
      
      const response = await fetch(targetUrl, { headers });
      
      if (!response.ok) {
        console.error(`Proxy fetch failed for ${targetUrl}: ${response.status} ${response.statusText}`);
        return res.status(response.status).send(`Failed to fetch from source: ${response.statusText}`);
      }
      
      const contentType = response.headers.get('content-type');
      if (contentType) res.setHeader('Content-Type', contentType);
      
      const finalFilename = filename as string || targetUrl.split('/').pop() || 'download';
      const encodedFilename = encodeURIComponent(finalFilename);
      res.setHeader('Content-Disposition', `attachment; filename="${encodedFilename}"; filename*=UTF-8''${encodedFilename}`);
      
      const arrayBuffer = await response.arrayBuffer();
      res.send(Buffer.from(arrayBuffer));
    } catch (error) {
      console.error('Proxy download critical failure:', error);
      res.status(500).send("Internal server error during proxy download");
    }
  });

  // API 404 Handler - Catch all /api routes that didn't match
  app.use("/api", (req, res) => {
    res.status(404).json({ 
      success: false, 
      message: `API route ${req.method} ${req.originalUrl} not found` 
    });
  });

  // Vite middleware for development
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

  // Global error handler (should be after all routes)
  app.use(errorHandler);

  return app;
}

const app = await startServer();

if (process.env.NODE_ENV !== "production" || process.env.RUN_LOCAL === "true") {
  const PORT = parseInt(process.env.PORT || "3000", 10);
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

export default app;

