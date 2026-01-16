"use client"

import { Layout } from "../components/iris/Layout";
import { pageLoadAnimations } from '../animations';
import { IrisCard } from "../components/iris/IrisCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { FileText, Plus, Search, Trash2, Edit, Eye, Clock, User, FilePlus, FileEdit, Upload, FileDown, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, } from "../components/ui/dialog";
import { toast, Toaster } from "sonner";
import api from "../lib/api";
import { title } from "process";

interface Document {
  id: string;
  name: string;
  content: string;
  lastEdited: string;
  owner: string;
  shared: boolean;
}


export default function GoogleDocs() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isAppendOpen, setIsAppendOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [newDocName, setNewDocName] = useState("");
  const [newDocContent, setNewDocContent] = useState("");
  const [editDocName, setEditDocName] = useState("");
  const [editDocContent, setEditDocContent] = useState("");
  const [appendContent, setAppendContent] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [viewSearchQuery, setViewSearchQuery] = useState("");
  const [editSearchQuery, setEditSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isAppending, setIsAppending] = useState(false);

  const normalizedDocs = docs.map(doc => ({
    ...doc,
    displayName: doc.name || doc.name || 'Untitled Document',
  }));
  const filteredDocs = normalizedDocs.filter(doc =>
    doc.displayName.toLowerCase().includes(searchQuery.toLowerCase())
  );



  useEffect(() => {
    fetchDocs();
  }, []);

const fetchDocs = async () => {
  setIsLoading(true);
  try {
    const { data } = await api.get('/google/docs/list');
    const documents = Array.isArray(data) ? data : data.files ?? [];
    
    // Data ko format karein taaki modifiedTime 'lastEdited' mein chala jaye
    const formattedDocs = documents.map((doc: any) => ({
      ...doc,
      id: doc.id,
      name: doc.name || doc.title || 'Untitled',
      content: doc.content || '',
      // Agar API se modifiedTime aa raha hai toh use format karein, warna fallback
      lastEdited: doc.modifiedTime 
        ? new Date(doc.modifiedTime).toLocaleDateString() + ' ' + new Date(doc.modifiedTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
        : 'Unknown date',
      owner: doc.owners?.[0]?.displayName || 'Me',
    }));

    setDocs(formattedDocs);
  } catch (error) {
    toast.error("Failed to load documents");
  } finally {
    setIsLoading(false);
  }
};

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (fileList && fileList.length > 0) {
      setSelectedFiles(Array.from(fileList));
      if (fileList.length === 1) {
        setNewDocName(fileList[0].name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length > 0) {
      setSelectedFiles(Array.from(droppedFiles));
      if (droppedFiles.length === 1) {
        setNewDocName(droppedFiles[0].name.replace(/\.[^/.]+$/, ""));
      }
    }
  };
  const fetchDocContent = async (id: string): Promise<Document | null> => {
    try {
      const { data } = await api.get(`/google/docs/read?documentId=${id}`);
      if (data.success) {
        return {
          id: data.documentId,
          name: data.title,
          content: data.text,
          lastEdited: '',
          owner: '',
          shared: false,
        } as Document;
      } else {
        toast.error(data.message || 'Failed to load document');
        return null;
      }
    } catch (err) {
      toast.error('Error fetching document');
      return null;
    }
  };



  const readFileContent = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string || "");
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      let newDocsFromUpload = [];

      if (selectedFiles.length > 0) {
        for (const file of selectedFiles) {
          const content = await readFileContent(file);
          const { data } = await api.post('/google/docs/upload', {
            title: file.name.replace(/\.[^/.]+$/, ""),
            content: content
          });

          const uploadedDoc = {
            ...data,
            id: data.id || data.documentId,
            name: data.name || data.title || file.name.replace(/\.[^/.]+$/, ""),
            content: data.content || content,
            lastEdited: "Just now",
            owner: "Me"
          };
          newDocsFromUpload.push(uploadedDoc);
        }
        setDocs(prev => [...newDocsFromUpload, ...prev]);
        toast.success(`${selectedFiles.length} files uploaded`);
      }

      else if (newDocName.trim()) {
        const { data } = await api.post('/google/docs/create', {
          title: newDocName,
          content: newDocContent
        });

        const createdDoc = {
          ...data,
          id: data.id || data.documentId,
          name: data.name || data.title || newDocName,
          content: data.content || newDocContent,
          lastEdited: "Just now",
          owner: "Me"
        };

        setDocs(prev => [createdDoc, ...prev]);
        toast.success("Document created");
      }

      setIsCreateOpen(false);
      setNewDocName("");
      setNewDocContent("");
      setSelectedFiles([]);


    } catch (err) {
      console.error("Creation Error:", err);
      toast.error("Error creating document");
    } finally {
      setIsCreating(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedDoc) return;
    setIsUpdating(true);

    try {
      await api.patch('/google/docs/update', {
        documentId: selectedDoc.id,
        newText: editDocContent,
      });

      setIsEditOpen(false);
      toast.success("Document updated");
    } catch (err) {
      toast.error("Failed to update");
    } finally {
      setIsUpdating(false); // Loader Stop
    }
  };


  const handleAppend = async () => {
    if (!selectedDoc || !appendContent.trim()) return;

    setIsAppending(true);

    try {
      await api.post('/google/docs/append', {
        documentId: selectedDoc.id,
        text: appendContent,
      });

      setIsAppendOpen(false);
      setAppendContent("");
      toast.success("Content appended");
    } catch (err) {
      toast.error("Failed to append content");
    } finally {
      setIsAppending(false);
    }
  };


  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this document?")) return;

    setDeletingId(id);
    try {
      await api.delete(`/google/docs/delete`, {
        params: { documentId: id }
      });
      setDocs(prevDocs => prevDocs.filter(doc => doc.id !== id));
      toast.success("Document deleted successfully");
    } catch (err) {
      console.error("Delete Error:", err);
      toast.error("Delete failed. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const openEdit = async (doc: Document) => {
    setSelectedDoc(null);
    setEditDocName("");
    setEditDocContent("");
    setEditSearchQuery("");

    const fullDoc = await fetchDocContent(doc.id);
    if (!fullDoc) return;

    setSelectedDoc(fullDoc);
    setEditDocName(fullDoc.name);
    setEditDocContent(fullDoc.content);
    setIsEditOpen(true);
  };



  const openView = async (doc: Document) => {
    setSelectedDoc(null);
    setViewSearchQuery("");

    const fullDoc = await fetchDocContent(doc.id);
    if (!fullDoc) return;

    setSelectedDoc(fullDoc);
    setIsViewOpen(true);
  };


  const openAppend = (doc: Document) => {
    setSelectedDoc(doc);
    setAppendContent("");
    setIsAppendOpen(true);
  };

  const highlightSearchText = (text: string, search: string) => {
    if (!search.trim()) return text;

    const parts = text.split(new RegExp(`(${search})`, 'gi'));
    return parts.map((part, index) =>
      part.toLowerCase() === search.toLowerCase()
        ? `<mark class="bg-yellow-300 dark:bg-yellow-600 text-foreground">${part}</mark>`
        : part
    ).join('');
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
      <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8 ${pageLoadAnimations.header}`}>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-3">
            <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-accent" />
            Google Docs
          </h1>
          <p className="text-muted-foreground">Create, edit, and manage your documents</p>
        </div>
        <Button className="iris-glow gap-2 btn-animated hover:cursor-pointer" onClick={() => setIsCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          New Document
        </Button>
      </div>

      {/* Search */}
      <div className={`relative max-w-md mb-4 sm:mb-6 ${pageLoadAnimations.headerWithDelay(1)}`}>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search documents..."
          className="pl-10 bg-secondary/50 border-border/50"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocs.map((doc, i) => {
          const { className, style } = pageLoadAnimations.gridItem(i);
          return (
            <IrisCard
              key={doc.id}
              className={`${className} hover-scale`}
              style={style}
              contentClassName="flex flex-col h-full group cursor-pointer"
              hover={false}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center border border-accent/30">
                    <FileText className="w-5 h-5 text-accent" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate max-w-[150px] sm:max-w-[200px]">{doc.name}</h3>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      <span>{doc.lastEdited}</span>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-sm text-muted-foreground line-clamp-2 mb-3 sm:mb-4 flex-1">
                {doc.content}
              </p>

              <div className="flex items-center justify-between pt-4 border-t border-border/50 mt-auto">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {doc.shared && (
                    <span className="px-1.5 py-0.5 rounded bg-accent/10 text-accent">Shared</span>
                  )}
                </div>
                <div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="sm" onClick={() => openView(doc)} className="text-iris-warning hover:text-iris-warning hover:bg-iris-warning/10 hover:cursor-pointer">
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openAppend(doc)} className="text-accent hover:text-accent hover:bg-accent/10 hover:cursor-pointer">
                    <FileDown className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(doc)} className="text-foreground hover:text-foreground hover:bg-secondary hover:cursor-pointer">
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="!text-red-500 hover:!text-red-500 hover:bg-red-500/10 hover:cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(doc.id);
                    }}
                    disabled={deletingId === doc.id}
                  >
                    {deletingId === doc.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            </IrisCard>
          );
        })}
      </div>

      {filteredDocs.length === 0 && (
        <div className="text-center py-12">
          <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No documents found</p>
        </div>
      )}

      {/* Create Document Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); if (!open) { setSelectedFiles([]); setNewDocName(""); setNewDocContent(""); setIsDragging(false); } }}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FilePlus className="w-5 h-5 text-accent" />
              Create New Document
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Upload Document from Computer</label>
              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  multiple
                  accept=".txt,.doc,.docx"
                  onChange={handleFileSelect}
                  className="bg-secondary/50"
                  id="doc-file-upload"
                />
              </div>
            </div>

            {selectedFiles.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Selected Files:</label>
                <div className="space-y-1">
                  {selectedFiles.map((file, idx) => (
                    <div key={idx} className="text-sm p-2 bg-secondary/30 rounded flex items-center justify-between">
                      <span className="truncate">{file.name}</span>
                      <span className="text-xs text-muted-foreground ml-2">{(file.size / 1024).toFixed(2)} KB</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="relative">
              <div className="text-center text-xs text-muted-foreground mb-2">OR</div>
              <div
                className={`p-8 border-2 border-dashed rounded-lg text-center transition-colors cursor-pointer ${isDragging
                  ? 'border-accent bg-accent/10'
                  : 'border-border/50 hover:border-accent/50'
                  }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => document.getElementById('doc-file-upload')?.click()}
              >
                <Upload className={`w-8 h-8 mx-auto mb-2 ${isDragging ? 'text-accent' : 'text-muted-foreground'}`} />
                <p className="text-sm text-muted-foreground">
                  {isDragging ? 'Drop files here' : 'Drag and drop document files here or click to browse'}
                </p>
              </div>
            </div>

            <div className="relative">
              <div className="text-center text-xs text-muted-foreground mb-2">OR CREATE MANUALLY</div>
            </div>

            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Document Name</label>
              <Input
                placeholder="Enter document name..."
                value={newDocName}
                onChange={(e) => setNewDocName(e.target.value)}
                className="bg-secondary/50"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Content</label>
              <Textarea
                placeholder="Start writing your document..."
                value={newDocContent}
                onChange={(e) => setNewDocContent(e.target.value)}
                className="bg-secondary/50 min-h-[200px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button className=" hover:cursor-pointer" variant="outline" onClick={() => { setIsCreateOpen(false); setSelectedFiles([]); setNewDocName(""); setNewDocContent(""); }}>Cancel</Button>
            <Button onClick={handleCreate} className="iris-glow hover:cursor-pointer" disabled={selectedFiles.length === 0 && !newDocName.trim()}>
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Please wait
                </>
              ) : (
                selectedFiles.length > 0 ? `Upload (${selectedFiles.length})` : 'Create Document'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Document Dialog */}
      <Dialog open={isEditOpen} onOpenChange={(open) => { setIsEditOpen(open); if (!open) setEditSearchQuery(""); }}>
        <DialogContent className="bg-card border-border max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileEdit className="w-5 h-5 text-accent" />
              Edit Document
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Document Name</label>
              <Input
                placeholder="Enter document name..."
                value={editDocName}
                onChange={(e) => setEditDocName(e.target.value)}
                className="bg-secondary/50"
              />
            </div>
            {/* Search in Edit */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search in document..."
                className="pl-10 bg-secondary/50 border-border/50"
                value={editSearchQuery}
                onChange={(e) => setEditSearchQuery(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Content</label>
              <Textarea
                placeholder="Edit your document content..."
                value={editDocContent}
                onChange={(e) => setEditDocContent(e.target.value)}
                className="bg-secondary/50 min-h-[250px]"
              />
            </div>
            {editSearchQuery.trim() && (
              <div className="text-xs text-muted-foreground">
                Found {(editDocContent.match(new RegExp(editSearchQuery, 'gi')) || []).length} match(es)
              </div>
            )}
          </div>
          <DialogFooter>
            <Button className=" hover:cursor-pointer" variant="outline" onClick={() => { setIsEditOpen(false); setEditSearchQuery(""); }}>Cancel</Button>
            <Button onClick={handleEdit} className="iris-glow hover:cursor-pointer">
              {isUpdating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={isViewOpen} onOpenChange={(open) => { setIsViewOpen(open); if (!open) setViewSearchQuery(""); }}>
        <DialogContent className="bg-card border-border max-w-3xl w-[95vw] h-[85vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 border-b border-border/50">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <FileText className="w-6 h-6 text-primary" />
              <span className="truncate">{selectedDoc?.name}</span>
            </DialogTitle>

            <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2 font-mono">
              <span className="flex items-center gap-1.5 bg-secondary/50 px-2 py-1 rounded">
                <User className="w-3.5 h-3.5" />
                {selectedDoc?.owner || "System"}
              </span>
              <span className="flex items-center gap-1.5 bg-secondary/50 px-2 py-1 rounded">
                <Clock className="w-3.5 h-3.5" />
                {selectedDoc?.lastEdited || "Recently edited"}
              </span>
            </div>
          </DialogHeader>

          {/* Search bar inside Modal */}
          <div className="px-6 py-3 bg-secondary/20">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Find in document..."
                className="pl-10 h-9 bg-background/50 border-border/50 focus:ring-accent/50"
                value={viewSearchQuery}
                onChange={(e) => setViewSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* SCROLLABLE CONTENT AREA */}
          <div className="flex-1 overflow-y-auto p-6 bg-black/20 custom-scrollbar">
            {selectedDoc ? (
              <div
                className="prose prose-invert max-w-none text-slate-300 leading-relaxed text-sm sm:text-base selection:bg-accent/30"
                dangerouslySetInnerHTML={{
                  __html: highlightSearchText(selectedDoc.content || "", viewSearchQuery)
                }}
              />
            ) : (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-accent" />
              </div>
            )}
          </div>

          <DialogFooter className="p-4 border-t border-border/50 bg-card gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setIsViewOpen(false)} className="hover:cursor-pointer">
              Close
            </Button>
            <Button onClick={() => { setIsViewOpen(false); openEdit(selectedDoc!); }} className="iris-glow gap-2 hover:cursor-pointer">
              <Edit className="w-4 h-4" />
              Edit Document
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Append to Document Dialog */}
      <Dialog open={isAppendOpen} onOpenChange={setIsAppendOpen}>
        <DialogContent className="bg-card border-border max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileDown className="w-5 h-5 text-accent" />
              Append to Document
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-secondary/30 border border-border/50">
              <p className="text-sm font-medium mb-1">Document: {selectedDoc?.name}</p>
              <p className="text-xs text-muted-foreground">New content will be added to the end of the document</p>
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Content to Append</label>
              <Textarea
                placeholder="Enter content to append to the document..."
                value={appendContent}
                onChange={(e) => setAppendContent(e.target.value)}
                className="bg-secondary/50 min-h-[200px]"
              />
            </div>
            <div className="p-3 rounded-lg bg-secondary/30 border border-accent/30">
              <p className="text-xs font-medium mb-2 text-accent">Preview: Current document end</p>
              <p className="text-xs text-muted-foreground line-clamp-3 whitespace-pre-wrap">
                {selectedDoc?.content ? selectedDoc.content.slice(-150) : ""}
              </p>

              {appendContent.trim() && (
                <>
                  <div className="my-2 border-t border-accent/50 pt-2">
                    <p className="text-xs font-medium text-accent mb-1">↓ New content will be added here ↓</p>
                  </div>
                  <p className="text-xs whitespace-pre-wrap line-clamp-3">{appendContent}</p>
                </>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button className=" hover:cursor-pointer" variant="outline" onClick={() => setIsAppendOpen(false)}>Cancel</Button>
            <Button onClick={handleAppend} className="iris-glow hover:cursor-pointer" disabled={!appendContent.trim()}>
              {isAppending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Appending...
                </>
              ) : (
                'Append Content'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
