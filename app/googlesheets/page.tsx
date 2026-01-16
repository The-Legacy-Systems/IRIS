"use client"

import { Layout } from "../components/iris/Layout";
import { pageLoadAnimations } from '../animations';
import { IrisCard } from "../components/iris/IrisCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Sheet, Plus, Search, Trash2, Edit, Eye, Clock, Download, Table, Save, Upload, FileText, Loader2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import { toast, Toaster } from "sonner";
import { useEffect } from "react";
import api from "../lib/api";

interface Spreadsheet {
  id: string;
  name: string;
  rows: number;
  columns: number;
  lastEdited: string;
  data: string[][];
  values?: string[][];
  webViewLink?: string; // Ye line add karein agar nahi hai
}


export default function GoogleSheets() {
  const [sheets, setSheets] = useState<Spreadsheet[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedSheet, setSelectedSheet] = useState<Spreadsheet | null>(null);
  const [newSheetName, setNewSheetName] = useState("");
  const [editData, setEditData] = useState<string[][]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editRange, setEditRange] = useState("");
  const [editContent, setEditContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editMode, setEditMode] = useState<"append" | "update" | "format" | "formula">("append");
  const [formulaInput, setFormulaInput] = useState("");
  const [actionLoading, setActionLoading] = useState<{ id: string, type: string } | null>(null);


  const filteredSheets = sheets.filter(sheet =>
    sheet.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    fetchSheets();
  }, []);

  const handleView = (sheet: Spreadsheet) => {
    // Agar backend se direct link aa raha hai
    if (sheet.webViewLink) {
      window.open(sheet.webViewLink, '_blank', 'noopener,noreferrer');
    }
    // Agar link nahi hai, to ID se manual link generate karein
    else if (sheet.id) {
      const manualLink = `https://docs.google.com/spreadsheets/d/${sheet.id}`;
      window.open(manualLink, '_blank', 'noopener,noreferrer');
    } else {
      toast.error("Link not found for this spreadsheet");
    }
  };

  const fetchSheets = async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/google/sheets/list');
      console.log(data)
      setSheets(data.files);
    } catch (error) {
      toast.error("Failed to load spreadsheets");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (fileList && fileList.length > 0) {
      setSelectedFiles(Array.from(fileList));
      if (fileList.length === 1) {
        setNewSheetName(fileList[0].name.replace(/\.[^/.]+$/, ""));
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
        setNewSheetName(droppedFiles[0].name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const parseCSV = (text: string): string[][] => {
    const lines = text.split('\n');
    return lines.map(line => line.split(',').map(cell => cell.trim()));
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
    setIsSubmitting(true);
    try {
      if (selectedFiles.length > 0) {
        for (const file of selectedFiles) {
          const content = await readFileContent(file);
          const parsedData = parseCSV(content);

          await api.post('/google/sheets/create', {
            name: file.name.replace(/\.[^/.]+$/, ""),
            data: parsedData,
            rows: parsedData.length,
            columns: parsedData[0]?.length || 0
          });
        }
        toast.success(`${selectedFiles.length} file(s) uploaded`);
      } else if (newSheetName.trim()) {
        await api.post('/google/sheets/create', {
          name: newSheetName,
          data: [["Column A", "Column B", "Column C", "Column D", "Column E"]],
          rows: 1,
          columns: 5
        });
        toast.success("Spreadsheet created");
      }

      await fetchSheets();

      setIsCreateOpen(false);
      setNewSheetName("");
      setSelectedFiles([]);
    } catch (err) {
      console.error(err);
      toast.error("Error creating spreadsheet");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openView = (sheet: Spreadsheet) => {
    handleView(sheet); // Ab modal khulne ki jagah redirect karega
  };

  const openEdit = (sheet: Spreadsheet) => {
    setSelectedSheet(sheet);
    setEditData(sheet.data?.map(row => [...row]) || []);
    setIsEditOpen(true);
  };


  const handleCellChange = (rowIndex: number, colIndex: number, value: string) => {
    const newData = editData.map((row, rIdx) =>
      rIdx === rowIndex
        ? row.map((cell, cIdx) => cIdx === colIndex ? value : cell)
        : row
    );
    setEditData(newData);
  };

  const handleAddRow = (defaultValues?: (string | number)[]) => {
    let newRow: string[];

    if (defaultValues && Array.isArray(defaultValues)) {
      newRow = defaultValues.map(String);
    } else if (editData && editData.length > 0) {
      newRow = editData[0].map(() => "");
    } else {
      newRow = [""];
    }

    setEditData([...editData, newRow]);
  };

  const handleEditSubmit = async () => {
    if (!selectedSheet) return;
    setIsSubmitting(true);

    try {
      let endpoint = "";
      let payload = {};

      // Mode ke hisaab se endpoint aur payload decide hoga
      switch (editMode) {
        case "append":
          endpoint = "/google/sheets/append";
          payload = {
            spreadsheetId: selectedSheet.id,
            range: editRange,
            content: editContent // CSV or standard text
          };
          break;

        case "update":
          endpoint = "/google/sheets/update";
          payload = {
            spreadsheetId: selectedSheet.id,
            range: editRange,
            content: editContent
          };
          break;

        case "format":
          endpoint = "/google/sheets/format"; // Alag link for formatting
          payload = {
            spreadsheetId: selectedSheet.id,
            range: editRange,
            // Formatting data usually JSON stringify hoker jati hai
            styles: editContent
          };
          break;

        case "formula":
          endpoint = "/google/sheets/formula"; // Alag link for formulas
          payload = {
            spreadsheetId: selectedSheet.id,
            range: editRange,
            formula: formulaInput
          };
          break;

        default:
          throw new Error("Invalid edit mode");
      }

      // API Request
      await api.post(endpoint, payload);

      toast.success(`Changes applied: ${editMode.toUpperCase()} successful`);

      // Cleanup
      setIsEditOpen(false);
      setEditContent("");
      setEditRange("");
      setFormulaInput("");

      // Optional: Refresh list to see changes
      fetchSheets();

    } catch (err: any) {
      console.error("Edit Error:", err);
      toast.error(err.response?.data?.message || `Failed to apply ${editMode}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/google/sheets/${id}`);
      setSheets(sheets.filter(s => s.id !== id));
      toast.success("Spreadsheet deleted");
    } catch (err) {
      toast.error("Delete failed");
    }
  };

  const handleDownload = (sheet: Spreadsheet) => {
    const csvContent = sheet.data.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${sheet.name}.csv`);
    link.click();
    toast.success(`Downloading ${sheet.name}...`);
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
            <Sheet className="w-6 h-6 sm:w-8 sm:h-8 text-iris-success" />
            Google Sheets
          </h1>
          <p className="text-muted-foreground">Create, view, edit, and delete spreadsheets</p>
        </div>
        <Button className="iris-glow gap-2 btn-animated hover:cursor-pointer" onClick={() => setIsCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          New Sheet
        </Button>
      </div>

      {/* Search */}
      <div className={`relative max-w-md mb-4 sm:mb-6 ${pageLoadAnimations.headerWithDelay(1)}`}>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search spreadsheets..."
          className="pl-10 bg-secondary/50 border-border/50"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Sheets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSheets.map((sheet, i) => {
          const { className, style } = pageLoadAnimations.gridItem(i);
          return (
            <IrisCard
              key={sheet.id}
              className={`${className} hover-scale`}
              style={style}
              contentClassName="h-full group cursor-pointer"
              hover={false}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-iris-success/10 flex items-center justify-center border border-iris-success/30">
                    <Sheet className="w-5 h-5 text-iris-success" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate max-w-[150px] sm:max-w-[200px]">{sheet.name}</h3>
                  </div>
                </div>
              </div>

              {/* Mini Preview */}
              <div className="overflow-hidden rounded border border-border/50 mb-4">
                <table className="w-full text-xs">
                  <tbody>
                    {sheet.values?.slice(0, 3).map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx === 0 ? "bg-secondary/50" : ""}>
                        {row.slice(0, 4).map((cell, cIdx) => (
                          <td key={cIdx} className="px-2 py-1 border-r border-border/30 truncate max-w-[80px]">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-end gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity pt-3 border-t border-border/50">
                {/* View Button */}
                {/* View Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleView(sheet)} // Check karein handleView hi call ho raha ho
                  className="hover:cursor-pointer text-iris-warning hover:text-iris-warning hover:bg-iris-warning/10"
                >
                  <Eye className="w-4 h-4" />
                </Button>

                {/* Edit Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEdit(sheet)}
                  disabled={actionLoading?.id === sheet.id}
                  className="hover:cursor-pointer text-foreground hover:text-foreground hover:bg-secondary"
                >
                  {actionLoading?.id === sheet.id && actionLoading?.type === 'edit' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-iris-blue" />
                  ) : (
                    <Edit className="w-4 h-4" />
                  )}
                </Button>

                {/* Download Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="hover:cursor-pointer gap-1 text-iris-success hover:text-iris-success hover:bg-iris-success/10"
                  disabled={actionLoading?.id === sheet.id}
                  onClick={async () => {
                    setActionLoading({ id: sheet.id, type: 'download' });
                    await handleDownload(sheet);
                    setActionLoading(null);
                  }}
                >
                  {actionLoading?.id === sheet.id && actionLoading?.type === 'download' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </Button>

                {/* Delete Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={actionLoading?.id === sheet.id}
                  className="!text-red-500 hover:!text-red-500 hover:bg-red-500/10 hover:cursor-pointer"
                  onClick={async () => {
                    if (confirm("Are you sure?")) {
                      setActionLoading({ id: sheet.id, type: 'delete' });
                      await handleDelete(sheet.id);
                      setActionLoading(null);
                    }
                  }}
                >
                  {actionLoading?.id === sheet.id && actionLoading?.type === 'delete' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </IrisCard>
          );
        })}

      </div>

      {filteredSheets.length === 0 && (
        <div className="text-center py-12">
          <Sheet className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No spreadsheets found</p>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); if (!open) { setSelectedFiles([]); setNewSheetName(""); setIsDragging(false); } }}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-iris-success" />
              Create New Spreadsheet
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Upload Spreadsheet from Computer</label>
              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  multiple
                  accept=".csv,.xls,.xlsx"
                  onChange={handleFileSelect}
                  className="bg-secondary/50"
                  id="sheet-file-upload"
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
                  ? 'border-iris-success bg-iris-success/10'
                  : 'border-border/50 hover:border-iris-success/50'
                  }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => document.getElementById('sheet-file-upload')?.click()}
              >
                <Upload className={`w-8 h-8 mx-auto mb-2 ${isDragging ? 'text-iris-success' : 'text-muted-foreground'}`} />
                <p className="text-sm text-muted-foreground">
                  {isDragging ? 'Drop files here' : 'Drag and drop spreadsheet files here or click to browse'}
                </p>
              </div>
            </div>

            <div className="relative">
              <div className="text-center text-xs text-muted-foreground mb-2">OR CREATE MANUALLY</div>
            </div>

            <div>
              <label className="text-xs sm:text-sm font-medium mb-2 block">Spreadsheet Name</label>
              <Input
                placeholder="Enter spreadsheet name..."
                value={newSheetName}
                onChange={(e) => setNewSheetName(e.target.value)}
                className="bg-secondary/50"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="hover:cursor-pointer"
              onClick={() => { setIsCreateOpen(false); setSelectedFiles([]); setNewSheetName(""); }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>

            <Button
              onClick={handleCreate}
              className="iris-glow gap-2 bg-iris-glow hover:bg-iris-glow/80 hover:cursor-pointer text-white transition-all duration-200 shadow-lg hover:shadow-iris-success/20 disabled:opacity-70 disabled:cursor-not-allowed"
              disabled={isSubmitting || (selectedFiles.length === 0 && !newSheetName.trim())}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  {selectedFiles.length > 0 ? (
                    <>
                      <Upload className="w-4 h-4" />
                      Upload ({selectedFiles.length})
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Create Sheet
                    </>
                  )}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="bg-card border-border max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sheet className="w-5 h-5 text-iris-success" />
              {selectedSheet?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-auto max-h-[60vh]">
            <table className="w-full text-sm border-collapse">
              <tbody>
                {selectedSheet?.data?.map((row, rIdx) => (
                  <tr key={rIdx} className={rIdx === 0 ? "bg-secondary/50 font-medium" : ""}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-2 py-1 border border-border/30 truncate">
                        {cell}
                      </td>
                    ))}
                  </tr>
                )) || null}

              </tbody>
            </table>
          </div>
          <DialogFooter>
            <Button variant="outline" className="hover:cursor-pointer" onClick={() => setIsViewOpen(false)}>Close</Button>
            <Button onClick={() => { setIsViewOpen(false); openEdit(selectedSheet!); }} className="gap-2 hover:cursor-pointer">
              <Edit className="w-4 h-4" />
              Edit Sheet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-accent" />
              Edit Spreadsheet: {selectedSheet?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Action Type</label>
              <select
                className="w-full p-2 rounded-md border border-border bg-background"
                value={editMode}
                onChange={(e) => setEditMode(e.target.value as any)}
              >
                <option value="append">Append Data (Add to end)</option>
                <option value="update">Update Cell (Overwrite)</option>
                <option value="format">Formatting (Styles)</option>
                <option value="formula">Formulas (Calculations)</option>
              </select>
            </div>
            <hr className="border-border/50" />
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Range (e.g., A1 or Sheet1!A1:B2)</label>
                <Input
                  placeholder="A1 or Sheet1!A1"
                  value={editRange}
                  onChange={(e) => setEditRange(e.target.value)}
                />
              </div>
              {editMode === "formula" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Formula</label>
                  <Input
                    placeholder="e.g., =SUM(A1:A10)"
                    value={formulaInput}
                    onChange={(e) => setFormulaInput(e.target.value)}
                  />
                </div>
              )}
              {editMode === "format" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Style Configuration</label>
                  <textarea
                    className="w-full min-h-[100px] p-3 rounded-md border border-border bg-secondary/30 focus:ring-1 focus:ring-accent outline-none text-sm"
                    placeholder="Enter CSS or JSON for formatting..."
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                  />
                </div>
              )}
              {(editMode === "append" || editMode === "update") && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    {editMode === "append" ? "Content to Append" : "New Cell Content"}
                  </label>
                  <textarea
                    className="w-full min-h-[100px] p-3 rounded-md border border-border bg-secondary/30 focus:ring-1 focus:ring-accent outline-none text-sm"
                    placeholder="Enter text or data..."
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsEditOpen(false)}
              disabled={isSubmitting}
              className="hover:cursor-pointer"
            >
              Cancel
            </Button>

            <Button
              className="iris-glow gap-2 bg-iris-glow hover:bg-iris-blue/90 hover:cursor-pointer text-white min-w-[140px] transition-all duration-200"
              onClick={handleEditSubmit}
              disabled={isSubmitting || !editRange || (editMode !== 'formula' && !editContent)}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Applying...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Apply Changes
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
