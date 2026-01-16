"use client";

import { Layout } from "../components/iris/Layout";
import { IrisCard } from "../components/iris/IrisCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  HardDrive,
  FolderOpen,
  FileText,
  Video,
  Download,
  Share2,
  Trash2,
  Upload,
  Search,
  Grid,
  List,
  Plus,
  ArrowLeft,
  Eye,
  Loader2,
  FileIcon
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { toast, Toaster } from "sonner";
import { pageLoadAnimations } from '../animations';
import api from "../lib/api";

interface DriveFile {
  id: string;
  name: string;
  type: string;
  size: string;
  modified: string;
  shared: boolean;
  content?: string;
}

export default function GoogleDrive() {
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentFolder, setCurrentFolder] = useState<DriveFile | null>(null);
  const [folderHistory, setFolderHistory] = useState<DriveFile[]>([]);
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<DriveFile | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [storageStats, setStorageStats] = useState({ used: 0, total: 15 });
  const [isUploading, setIsUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  // Fetch Files Function
  const fetchFiles = async (parentId: string | null = null) => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/google/drive/list', {
        params: { parentId }
      });
      console.log(data)
      setFiles(data.data.files || []);
      if (data.storage) setStorageStats(data.storage);
    } catch (error) {
      toast.error("Failed to sync drive");
      console.error("Fetch Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load and folder change
  useEffect(() => {
    fetchFiles(currentFolder?.id || null);
  }, [currentFolder]);

  // Client-side filtering for Search
  const filteredFiles = useMemo(() => {
    return files.filter(file =>
      (file.name || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
    );
  }, [files, searchQuery]);


  const getFileIcon = (type?: string) => {
    switch ((type || "").toLowerCase()) {
      case "folder":
        return <FolderOpen className="w-5 h-5 text-amber-500" />;
      case "sheet":
      case "excel":
        return <FileText className="w-5 h-5 text-emerald-500" />;
      case "video":
        return <Video className="w-5 h-5 text-iris-pink" />;
      case "pdf":
        return <FileText className="w-5 h-5 text-red-500" />;
      case "image":
        return <FileText className="w-5 h-5 text-iris-pink" />;
      default:
        return <FileIcon className="w-5 h-5 text-primary" />;
    }
  };


  const handleFileClick = (file: DriveFile) => {
    if (file.type === "folder") {
      setFolderHistory(prev => (currentFolder ? [...prev, currentFolder] : prev));
      setCurrentFolder(file);
    } else {
      setSelectedFile(file);
      setIsViewOpen(true);
    }
  };

  const handleGoBack = () => {
    if (folderHistory.length > 0) {
      const newHistory = [...folderHistory];
      const previousFolder = newHistory.pop();
      setFolderHistory(newHistory);
      setCurrentFolder(previousFolder || null);
    } else if (currentFolder) {
      setCurrentFolder(null);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;

    setIsCreating(true);
    try {
      const { data } = await api.post('/google/drive/create-folder', {
        name: newFolderName,
        parentId: currentFolder?.id || null
      });

      const createdItem = data.data || data;

      const newFolderObj: DriveFile = {
        id: createdItem.id,
        name: createdItem.name || newFolderName,
        type: "folder",
        size: "—",
        modified: "Just now",
        shared: false
      };

      // Naya folder list ke shuru mein add karein
      setFiles(prev => [newFolderObj, ...prev]);

      setIsNewFolderOpen(false);
      setNewFolderName("");
      toast.success("Folder created");
    } catch (err) {
      console.error("Folder creation error:", err);
      toast.error("Could not create folder");
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;

    setIsUploading(true);

    const formData = new FormData();
    selectedFiles.forEach(file => formData.append("files", file));
    if (currentFolder) formData.append("parentId", currentFolder.id);

    try {
      const res = await api.post("/google/drive/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const responseData = res.data?.data || res.data;

      let uploadedFiles = [];
      if (Array.isArray(responseData.files)) {
        uploadedFiles = responseData.files;
      } else if (responseData.file) {
        uploadedFiles = [responseData.file];
      } else if (Array.isArray(responseData)) {
        uploadedFiles = responseData;
      }

      if (uploadedFiles.length > 0) {
        setFiles(prev => [...uploadedFiles, ...prev]);
      } else {
        fetchFiles(currentFolder?.id || null);
      }

      setIsUploadOpen(false);
      setSelectedFiles([]);
      toast.success("Upload complete");
    } catch (err) {
      console.error("Upload Error:", err);
      toast.error("Upload failed");
    } finally {
      setIsUploading(false);
    }
  };


  const handleDelete = async (file: DriveFile) => {
    setDeletingId(file.id);
    try {
      await api.delete(`/google/drive/delete/${file.id}`);
      setFiles(prev => prev.filter(f => f.id !== file.id));
      toast.success("Deleted successfully");
    } catch (err) {
      toast.error("Delete failed");
    } finally {
      setDeletingId(null);
    }
  };

  // Download Functionality
  const handleDownload = async (file: DriveFile) => {
    try {
      toast.info(`Preparing ${file.name}...`);

      // Hum window.open ya link tag use karenge taaki browser download handle kare
      const downloadUrl = `/api/google/drive/download?fileId=${file.id}&fileName=${encodeURIComponent(file.name)}`;

      // Hidden anchor element create karke click karwana sabse safe method hai
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', file.name);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("Download started!");
    } catch (err) {
      console.error("Download failed", err);
      toast.error("Could not download file");
    }
  };

  // Share Functionality (Public Link Copy)
  const handleShare = async (file: DriveFile) => {
    try {
      // Yahan prompt le rahe hain kyunki backend ko emailAddress chahiye
      const emailToShareWith = prompt("Enter the email address to share with:");
      if (!emailToShareWith) return;

      const { data } = await api.post(`/google/drive/share`, {
        fileId: file.id,
        emailAddress: emailToShareWith,
        role: 'reader'
      });

      if (data.success) {
        // Clipboard par link copy karein (webViewLink backend se aa raha hai)
        const shareLink = data.file.webViewLink;
        await navigator.clipboard.writeText(shareLink);
        toast.success(`Access granted to ${emailToShareWith} & link copied!`);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to share file");
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Layout>
      <Toaster
        position="top-right"
        theme="dark"
        duration={2000}
        richColors
        expand={false}
        toastOptions={{
          style: {
            background: 'rgba(255, 255, 255, 0.03)',
            backdropFilter: 'blur(15px) saturate(180%)',
            WebkitBackdropFilter: 'blur(15px) saturate(180%)',
            border: '1px solid rgba(168, 85, 247, 0.2)',
            borderTop: '1px solid rgba(168, 85, 247, 0.4)',
            color: '#efeff1',
            fontSize: '13px',
            letterSpacing: '0.02em',
            borderRadius: '12px',
            boxShadow: '0 10px 30px -5px rgba(0, 0, 0, 0.5), 0 0 15px rgba(168, 85, 247, 0.1)',
            padding: '12px 20px',
          },
        }}
      />
      {/* Header */}
      <div className={`mb-6 sm:mb-8 ${pageLoadAnimations.header}`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2 sm:gap-3">
              <HardDrive className="w-6 h-6 sm:w-8 sm:h-8 text-accent" />
              Google Drive
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base">Manage your files and folders</p>
          </div>
          <Button className="iris-glow gap-2 btn-animated w-full sm:w-auto hover:cursor-pointer" onClick={() => setIsUploadOpen(true)}>
            <Upload className="w-4 h-4" />
            Upload
          </Button>
        </div>
      </div>

      {/* Toolbar & Breadcrumbs */}
      <div className={`space-y-4 mb-6 ${pageLoadAnimations.cardWithDelay(2)}`}>
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setCurrentFolder(null); setFolderHistory([]); }}
            className={!currentFolder ? "text-accent" : ""}
          >
            My Drive
          </Button>
          {folderHistory.map((folder, idx) => (
            <div key={folder.id} className="flex items-center gap-2">
              <span className="text-muted-foreground">/</span>
              <Button variant="ghost" size="sm" onClick={() => {
                const newHistory = folderHistory.slice(0, idx);
                setFolderHistory(newHistory);
                setCurrentFolder(folder);
              }}>{folder.name}</Button>
            </div>
          ))}
          {currentFolder && (
            <>
              <span className="text-muted-foreground">/</span>
              <span className="text-sm font-semibold px-3">{currentFolder.name}</span>
            </>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search files..."
              className="pl-10 bg-secondary/50 border-border/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="border border-border/50 rounded-lg p-1 bg-secondary/30 flex">
              <Button className="hover:cursor-pointer" variant={viewMode === "list" ? "secondary" : "ghost"} size="sm" onClick={() => setViewMode("list")}>
                <List className="w-4 h-4" />
              </Button>
              <Button className="hover:cursor-pointer" variant={viewMode === "grid" ? "secondary" : "ghost"} size="sm" onClick={() => setViewMode("grid")}>
                <Grid className="w-4 h-4" />
              </Button>
            </div>
            <Button variant="outline" size="sm" className="gap-2 hover:cursor-pointer" onClick={() => setIsNewFolderOpen(true)}>
              <Plus className="w-4 h-4" /> New Folder
            </Button>
          </div>
        </div>
      </div>

      {/* Files Content */}
      {/* Files Content */}
      <IrisCard contentClassName="p-0 min-h-[400px]" delay={3} hover={false} fullHeight={false}>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-accent mb-2" />
            <p className="text-sm text-muted-foreground">Syncing your files...</p>
          </div>
        ) : filteredFiles.length > 0 ? (
          viewMode === "list" ? (
            /* Optimized Table View */
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-xs text-muted-foreground uppercase border-b border-border/50">
                  <tr>
                    <th className="px-6 py-3 font-medium">Name</th>
                    <th className="px-6 py-3 font-medium hidden md:table-cell">Size</th>
                    <th className="px-6 py-3 font-medium hidden sm:table-cell">Modified</th>
                    <th className="px-6 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                {/* List View Table Body */}
                <tbody className="divide-y divide-border/30">
                  {filteredFiles.map((file) => (
                    <tr
                      key={file.id}
                      className="cursor-pointer bg-transparent hover:bg-white/[0.04] transition-colors duration-75 relative group"
                      style={{ height: "56px" }}
                      onClick={() => handleFileClick(file)}
                      onMouseEnter={() => setHoveredRow(file.id)}
                      onMouseLeave={() => setHoveredRow(null)}
                    >
                      {/* Name Column */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {getFileIcon(file.type)}
                          <span className="text-sm font-medium truncate max-w-[200px]">
                            {file.name}
                          </span>
                        </div>
                      </td>

                      {/* Size Column */}
                      <td className="px-6 py-4 text-sm text-muted-foreground hidden md:table-cell">
                        {file.size}
                      </td>

                      {/* Modified Column */}
                      <td className="px-6 py-4 text-sm text-muted-foreground hidden sm:table-cell">
                        {file.modified}
                      </td>

                      {/* Actions Column */}
                      <td className="px-6 py-4 text-right">
                        <div
                          className={`flex justify-end gap-2 transition-opacity duration-75 ${hoveredRow === file.id ? "opacity-100 visible" : "opacity-0 invisible"
                            }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {file.type !== "folder" && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDownload(file)}
                                className="text-primary hover:bg-primary/10 h-8 w-8 p-0"
                              >
                                <Download className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleShare(file)}
                                className="text-emerald-500 hover:bg-emerald-500/10 h-8 w-8 p-0"
                              >
                                <Share2 className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(file)}
                            className="text-red-500 hover:bg-red-500/10 h-8 w-8 p-0"
                          >
                            {deletingId === file.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            /* Grid View - Yahan bhi group add kiya hai */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 p-6">
              {filteredFiles.map((file) => (
                <div
                  key={file.id}
                  // UPDATE: 'group' class hamesha map ke pehle element par rakhein
                  className="relative group p-4 rounded-xl border border-border/50 bg-secondary/20 hover:border-accent/50 hover:bg-secondary/40 transition-all cursor-pointer text-center"
                  onClick={() => handleFileClick(file)}
                >
                  <div
                    className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(file)} className="h-7 w-7 p-0 text-red-500">
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  <div className="mb-3 flex justify-center">{getFileIcon(file.type)}</div>
                  <p className="text-xs font-medium truncate mb-1">{file.name}</p>
                  <p className="text-[10px] text-muted-foreground">{file.size || file.modified}</p>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="text-center py-20">
            <FolderOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground">No files found in this folder</p>
          </div>
        )}
      </IrisCard>

      {/* Dialogs remain similar but with clean logic */}
      <Dialog open={isNewFolderOpen} onOpenChange={setIsNewFolderOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Folder</DialogTitle></DialogHeader>
          <Input
            placeholder="Folder name"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
          />
          <DialogFooter>
            <Button className="hover:cursor-pointer" variant="outline" onClick={() => setIsNewFolderOpen(false)}>Cancel</Button>
            <Button className="hover:cursor-pointer" onClick={handleCreateFolder}>
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Upload Files</DialogTitle></DialogHeader>
          <div
            className={`p-10 border-2 border-dashed rounded-lg text-center ${isDragging ? 'border-accent bg-accent/5' : 'border-border'}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files) setSelectedFiles(Array.from(e.dataTransfer.files));
            }}
          >
            <Input
              type="file"
              multiple
              className="hidden"
              id="file-input"
              onChange={(e) => e.target.files && setSelectedFiles(Array.from(e.target.files))}
            />
            <label htmlFor="file-input" className="cursor-pointer">
              <Upload className="w-10 h-10 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm">Click to select or drag and drop</p>
              {selectedFiles.length > 0 && <p className="mt-2 text-accent font-medium">{selectedFiles.length} files selected</p>}
            </label>
          </div>
          <DialogFooter>
            <Button className="hover:cursor-pointer" variant="outline" onClick={() => setIsUploadOpen(false)}>Cancel</Button>
            <Button
              className="hover:cursor-pointer min-w-[120px]"
              disabled={selectedFiles.length === 0 || isUploading}
              onClick={handleUpload}
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                "Upload Now"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}