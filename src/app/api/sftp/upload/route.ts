export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import Busboy from "busboy";
import { Readable } from "stream";
import { getSFTPConnection } from "@/lib/sftp";
import { validatePath } from "@/lib/validatePath";

export async function POST(req: NextRequest): Promise<Response> {
  const sftp = await getSFTPConnection();

  return new Promise((resolve) => {
    const busboy = Busboy({
      headers: {
        "content-type": req.headers.get("content-type") || "",
      },
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB limit
      },
    });

    let targetDir = "/upload";
    let fileProcessed = false;

    busboy.on("field", (name, val) => {
      if (name === "path") {
        try {
          targetDir = validatePath(val);
        } catch (e) {
          console.error("Path validation failed during upload:", e);
        }
      }
    });

    busboy.on("file", (fieldname, file, { filename }) => {
      fileProcessed = true;
      const remotePath = `${targetDir}/${filename}`;
      console.log(`Streaming upload to ${remotePath}`);

      // Using the underlying ssh2 sftp to get a real write stream
      const rawSftp = (sftp as any).sftp;
      if (!rawSftp) {
        return resolve(NextResponse.json({ error: "SFTP subsystem not available" }, { status: 500 }));
      }

      const outStream = rawSftp.createWriteStream(remotePath);

      file.pipe(outStream);

      outStream.on("finish", () => {
        console.log(`Upload finished: ${remotePath}`);
        resolve(
          NextResponse.json(
            {
              message: "File uploaded successfully",
              filePath: remotePath,
            },
            { status: 201 }
          )
        );
      });

      outStream.on("error", (err: Error) => {
        console.error("SFTP WriteStream error:", err);
        resolve(NextResponse.json({ error: "Failed to write file to SFTP" }, { status: 500 }));
      });

      file.on("limit", () => {
        console.warn("File size limit exceeded");
        outStream.destroy();
        resolve(NextResponse.json({ error: "File too large (100MB limit)" }, { status: 413 }));
      });
    });

    busboy.on("finish", () => {
      if (!fileProcessed) {
        resolve(NextResponse.json({ error: "No file uploaded" }, { status: 400 }));
      }
    });

    busboy.on("error", (err: unknown) => {
      console.error("Busboy error:", err);
      resolve(NextResponse.json({ error: "Upload processing error" }, { status: 500 }));
    });

    if (req.body) {
      Readable.fromWeb(req.body as any).pipe(busboy);
    } else {
      resolve(NextResponse.json({ error: "Empty request body" }, { status: 400 }));
    }
  });
}