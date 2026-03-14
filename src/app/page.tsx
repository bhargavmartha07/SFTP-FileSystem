"use client";

import { useEffect, useState, useTransition } from "react";

interface FileRights {
  user: string;
  group: string;
  other: string;
}

interface FileItem {
  name: string;
  type: string;
  size: number;
  modifyTime: number;
  rights?: FileRights;
}

export default function Home() {
  const [currentPath, setCurrentPath] = useState("/upload");
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [previewContent, setPreviewContent] = useState<string | null>(null);

  async function fetchFiles(path: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/sftp/list?path=${encodeURIComponent(path)}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      startTransition(() => {
        setFiles(data);
        setPreviewFile(null);
        setPreviewContent(null);
      });
    } catch (error) {
      console.error("Failed to fetch files", error);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchFiles(currentPath);
  }, [currentPath]);

  function navigateFolder(folder: string) {
    const newPath = currentPath === "/" ? `/${folder}` : `${currentPath}/${folder}`;
    setCurrentPath(newPath);
  }

  function goBack() {
    if (currentPath === "/upload") return;
    const parts = currentPath.split("/").filter(Boolean);
    parts.pop();
    const newPath = "/" + parts.join("/");
    setCurrentPath(newPath || "/upload");
  }

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("path", currentPath);
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/sftp/upload");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setUploadProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      setUploadProgress(null);
      fetchFiles(currentPath);
      e.target.value = "";
    };

    xhr.onerror = () => {
      alert("Upload failed");
      setUploadProgress(null);
    };

    xhr.send(formData);
  }

  async function handlePreview(file: FileItem) {
    const filePath = `${currentPath}/${file.name}`;
    setPreviewFile(file);

    if (file.type === "-" && isText(file.name)) {
      try {
        const res = await fetch(`/api/sftp/download?path=${encodeURIComponent(filePath)}`);
        const text = await res.text();
        setPreviewContent(text);
      } catch (error) {
        console.error("Preview failed", error);
        setPreviewContent("Error loading content");
      }
    } else {
      setPreviewContent(null);
    }
  }

  async function handleDelete(e: React.MouseEvent, fileName: string) {
    e.stopPropagation();
    if (!confirm(`Delete ${fileName}?`)) return;
    try {
      const res = await fetch(`/api/sftp/delete?path=${encodeURIComponent(currentPath + "/" + fileName)}`, {
        method: "DELETE",
      });
      if (res.ok) fetchFiles(currentPath);
    } catch (e) {
      console.error(e);
    }
  }

  async function handleMkdir() {
    const folderName = prompt("Enter new folder name:");
    if (!folderName) return;

    try {
      const res = await fetch("/api/sftp/mkdir", {
        method: "POST",
        body: JSON.stringify({ path: `${currentPath}/${folderName}` }),
      });
      if (res.ok) fetchFiles(currentPath);
      else {
        const data = await res.json();
        alert(`Error: ${data.error}`);
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function handleRename(e: React.MouseEvent, oldName: string) {
    e.stopPropagation();
    const newName = prompt(`Rename ${oldName} to:`, oldName);
    if (!newName || newName === oldName) return;

    try {
      const res = await fetch("/api/sftp/rename", {
        method: "PATCH",
        body: JSON.stringify({
          fromPath: `${currentPath}/${oldName}`,
          toPath: `${currentPath}/${newName}`,
        }),
      });
      if (res.ok) fetchFiles(currentPath);
      else {
        const data = await res.json();
        alert(`Error: ${data.error}`);
      }
    } catch (e) {
      console.error(e);
    }
  }

  function isImage(fileName: string) {
    return /\.(png|jpg|jpeg|gif|webp|svg)$/i.test(fileName);
  }

  function isText(fileName: string) {
    return /\.(txt|json|md|js|ts|css|html|yml|ini|conf)$/i.test(fileName);
  }

  const breadcrumbParts = currentPath.split("/").filter(Boolean);

  return (
    <div className="h-screen flex flex-col font-sans antialiased text-slate-800">
      {/* Header / Breadcrumbs */}
      <header data-test-id="breadcrumbs" className="h-16 glass-panel flex items-center px-6 justify-between z-10">
        <div className="flex items-center gap-2 overflow-hidden">
          <button
            onClick={() => setCurrentPath("/upload")}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
          >
            🏠
          </button>
          <div className="flex items-center text-sm font-medium">
            {breadcrumbParts.map((part, index) => {
              const path = "/" + breadcrumbParts.slice(0, index + 1).join("/");
              return (
                <div key={index} className="flex items-center">
                  <span className="mx-1 text-slate-300">/</span>
                  <button
                    onClick={() => setCurrentPath(path)}
                    className="px-2 py-1 hover:bg-slate-100 rounded transition-colors text-primary"
                  >
                    {part}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex gap-3 items-center">
          <button
            onClick={goBack}
            className="px-4 py-2 bg-slate-100 rounded-lg text-sm font-semibold hover:bg-slate-200 transition-colors"
          >
            ← Back
          </button>
          <button
            onClick={handleMkdir}
            className="bg-white border text-slate-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-all shadow-sm active:scale-95"
          >
            + New Folder
          </button>
          <label className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer hover:bg-primary-hover transition-all shadow-md active:scale-95">
            + Upload
            <input type="file" onChange={handleUpload} className="hidden" />
          </label>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden p-6 gap-6">
        {/* Sidebar: Directory Tree */}
        <aside
          data-test-id="directory-tree"
          className="w-1/4 glass-panel rounded-3xl p-6 flex flex-col gap-4 overflow-auto"
        >
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Directories</h2>
          <div className="flex flex-col gap-1">
            {files.filter(f => f.type === "d").map(dir => (
              <div key={dir.name} className="group relative">
                <button
                  data-test-id="dir-item"
                  onClick={() => navigateFolder(dir.name)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-all text-left animate-fade-in group"
                >
                  <span className="text-2xl group-hover:scale-110 transition-transform">📁</span>
                  <span className="font-semibold text-sm truncate pr-16">{dir.name}</span>
                </button>
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => handleRename(e, dir.name)}
                    className="p-1.5 bg-white border rounded-lg text-[10px] hover:bg-primary hover:text-white transition-all shadow-sm"
                    title="Rename"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={(e) => handleDelete(e, dir.name)}
                    className="p-1.5 bg-white border border-slate-100 rounded-lg text-[10px] text-accent hover:bg-accent hover:text-white transition-all shadow-sm"
                    title="Delete"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Main Content: File List */}
        <section
          data-test-id="file-list-view"
          className="flex-1 glass-panel rounded-3xl p-8 flex flex-col relative overflow-hidden"
        >
          {uploadProgress !== null && (
            <div className="absolute top-0 left-0 right-0 h-1 bg-slate-100 overflow-hidden">
              <div
                data-test-id="upload-progress-bar"
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}

          <div className="flex items-center justify-between mb-8">
            <h1 className="text-2xl font-black text-slate-900 flex items-center gap-3">
              Files
              {loading && <span className="w-2 h-2 bg-primary rounded-full animate-ping" />}
            </h1>
            <span className="text-xs font-bold text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
              {files.filter(f => f.type === "-").length} items
            </span>
          </div>

          <div className="flex flex-col gap-3 overflow-auto pr-2 pb-4">
            {loading ? (
              // Skeleton Loader
              Array(5).fill(0).map((_, i) => (
                <div key={i} className="h-16 bg-slate-50 rounded-2xl animate-pulse" />
              ))
            ) : (
              files
                .filter(file => file.type === "-")
                .map(file => (
                  <div
                    key={file.name}
                    data-test-id="file-item"
                    onClick={() => handlePreview(file)}
                    className="flex items-center justify-between p-4 rounded-2xl border border-transparent hover:border-slate-100 hover:bg-slate-50/50 transition-all cursor-pointer group animate-fade-in"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center group-hover:bg-white transition-colors">
                        {isImage(file.name) ? "🖼️" : "📄"}
                      </div>
                      <div>
                        <p className="font-bold text-sm">{file.name}</p>
                        <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black">
                          {(file.size / 1024).toFixed(1)} KB • {file.rights?.user || "rwx"}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <a
                        href={`/api/sftp/download?path=${encodeURIComponent(currentPath + "/" + file.name)}`}
                        onClick={e => e.stopPropagation()}
                        className="px-3 py-1.5 bg-white border rounded-lg text-xs font-bold hover:bg-primary hover:text-white hover:border-primary transition-all shadow-sm"
                      >
                        Download
                      </a>
                      <button
                        onClick={(e) => handleRename(e, file.name)}
                        className="px-3 py-1.5 bg-white border border-slate-100 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all shadow-sm"
                      >
                        Rename
                      </button>
                      <button
                        onClick={e => handleDelete(e, file.name)}
                        className="px-3 py-1.5 bg-white border border-slate-100 rounded-lg text-xs font-bold text-accent hover:bg-accent hover:text-white hover:border-accent transition-all shadow-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
            )}
            {!loading && files.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-20 grayscale opacity-50">
                <span className="text-6xl mb-4">📭</span>
                <p className="font-bold">This folder is empty</p>
              </div>
            )}
          </div>
        </section>

        {/* Sidebar: Preview */}
        <aside
          data-test-id="preview-panel"
          className="w-1/4 glass-panel rounded-3xl p-8 flex flex-col overflow-auto min-w-[300px]"
        >
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-6 font-black">Preview</h2>
          {!previewFile ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-30 px-6">
              <div className="text-5xl mb-4">🔍</div>
              <p className="text-sm font-bold">Select a file to view details and contents</p>
            </div>
          ) : (
            <div className="flex flex-col gap-6 animate-fade-in">
              <div className="p-4 bg-slate-50 rounded-2xl">
                <p className="text-xs text-slate-400 font-bold mb-1">FILENAME</p>
                <p className="font-black text-sm break-all">{previewFile.name}</p>
              </div>

              {isImage(previewFile.name) ? (
                <div className="rounded-2xl overflow-hidden border bg-slate-100 shadow-inner">
                  <img
                    data-test-id="preview-image"
                    src={`/api/sftp/download?path=${encodeURIComponent(currentPath + "/" + previewFile.name)}`}
                    alt="preview"
                    className="max-w-full"
                  />
                </div>
              ) : isText(previewFile.name) ? (
                <div className="flex flex-col gap-2">
                   <p className="text-xs text-slate-400 font-bold">CONTENT</p>
                  <pre
                    data-test-id="preview-text"
                    className="whitespace-pre-wrap text-[11px] font-mono leading-relaxed bg-slate-900 text-slate-300 p-5 rounded-2xl overflow-auto max-h-[400px] border-4 border-slate-800 shadow-xl"
                  >
                    {previewContent || "Loading..."}
                  </pre>
                </div>
              ) : (
                <div data-test-id="preview-unsupported" className="p-6 bg-slate-50 rounded-2xl flex flex-col items-center gap-4 text-center">
                  <div className="text-4xl">📎</div>
                  <div>
                    <p className="text-sm font-bold mb-1">Preview Unavailable</p>
                    <p className="text-xs text-slate-400">Metadata is available, but the file content cannot be displayed.</p>
                  </div>
                  <div className="w-full h-px bg-slate-200 my-2" />
                  <div className="flex flex-col gap-2 w-full text-left text-[11px] font-bold text-slate-500">
                    <p>TYPE: {previewFile.type}</p>
                    <p>SIZE: {(previewFile.size / 1024).toFixed(2)} KB</p>
                    <p>PERMS: {previewFile.rights?.user}{previewFile.rights?.group}{previewFile.rights?.other}</p>
                  </div>
                </div>
              )}

              <a
                href={`/api/sftp/download?path=${encodeURIComponent(currentPath + "/" + previewFile.name)}`}
                className="w-full py-4 bg-primary text-white rounded-2xl font-black text-center shadow-lg shadow-indigo-200 hover:shadow-xl hover:-translate-y-0.5 transition-all text-xs uppercase cursor-pointer"
              >
                Download File
              </a>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}