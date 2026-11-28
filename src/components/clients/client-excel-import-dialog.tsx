import React, { useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FileSpreadsheet,
  Download,
  Upload,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileCheck,
  Building2,
  Calendar,
  X,
  CreditCard,
  User,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import { pmsStore } from "@/lib/data/store";
import { ClientConstitution, ClientStatus } from "@/types";
import { toast } from "sonner";
import * as XLSX from "xlsx";

interface ClientExcelImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (importedCount: number, firstClient?: any) => void;
}

// Exact 19 columns requested
export const TEMPLATE_COLUMNS = [
  "S.No",
  "Client ID",
  "Client Name",
  "Reference",
  "Category",
  "Nature of Income",
  "Client Status",
  "Mobile",
  "Mail Id",
  "Address",
  "DOB/DOI",
  "PAN",
  "Father Name",
  "Bank A/C No.",
  "IFSC Code",
  "Account Type",
  "Aadhar No.",
  "Name as per Aadhar",
  "Remarks",
];

// Required columns to ensure the uploaded spreadsheet matches the template
const REQUIRED_TEMPLATE_HEADERS = [
  "client name",
  "pan",
  "mobile",
  "dob/doi",
];

// Rich sample rows demonstrating Corporate and Individual clients
const SAMPLE_ROWS = [
  [
    1,
    "CLI-001",
    "Linear Advisory Private Limited",
    "Linear Advisory",
    "Corporate / Company",
    "Business",
    "Active",
    "9876543210",
    "accounts@linearadvisory.com",
    "No. 14, Anna Salai, Guindy, Chennai, Tamil Nadu - 600032",
    "2018-05-12",
    "AAACL1234F",
    "Ramaswamy",
    "50200012345678",
    "HDFC0000123",
    "Current",
    "",
    "",
    "Annual audit & GST filing corporate client",
  ],
  [
    2,
    "CLI-002",
    "Rajesh Kumar",
    "Rajesh Kumar",
    "Individual / Proprietorship",
    "Business",
    "Active",
    "9841012345",
    "rajesh.k@gmail.com",
    "42, Gandhi Road, T. Nagar, Chennai, Tamil Nadu - 600017",
    "1988-11-24",
    "ABCDE1234F",
    "Kalyanasundaram",
    "001201509876",
    "SBIN0001234",
    "Savings",
    "123456789012",
    "Rajesh Kumar K",
    "IT return filing & advisory client",
  ],
];

/**
 * Robust date parser supporting Excel serial numbers, Date objects,
 * DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, and text dates.
 */
export function parseExcelDate(val: any): string {
  if (val === null || val === undefined || val === "") return "";

  // 1. If XLSX parsed cell as a native JavaScript Date object
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return "";
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  const str = String(val).trim();
  if (!str) return "";

  // 2. Numeric Excel serial number (typically between 1000 and 99999)
  if (/^\d+(\.\d+)?$/.test(str)) {
    const num = parseFloat(str);
    if (num > 1000 && num < 100000) {
      try {
        // Excel 1900 date system (offset 25569)
        const dateObj = new Date(Math.round((num - 25569) * 86400 * 1000));
        if (!isNaN(dateObj.getTime())) {
          const y = dateObj.getUTCFullYear();
          const m = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
          const d = String(dateObj.getUTCDate()).padStart(2, "0");
          return `${y}-${m}-${d}`;
        }
      } catch {}
    }
  }

  // 3. Already ISO format: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }

  // 4. DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = str.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, "0");
    const month = dmyMatch[2].padStart(2, "0");
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  // 5. YYYY/MM/DD or YYYY.MM.DD
  const ymdMatch = str.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, "0");
    const day = ymdMatch[3].padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // 6. Generic Date fallback (e.g. "24 Nov 1988")
  try {
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, "0");
      const d = String(parsed.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
  } catch {}

  return str;
}

/**
 * Determine entity constitution intelligently from legal name and PAN 4th character.
 */
function inferConstitution(name: string, pan: string, category: string): ClientConstitution {
  const upperName = (name || "").toUpperCase();
  const panChar = (pan || "").length >= 4 ? pan.charAt(3).toUpperCase() : "";

  if (upperName.includes("PRIVATE LIMITED") || upperName.includes("PVT LTD") || upperName.includes("PVT. LTD")) {
    return "Private Limited";
  }
  if (upperName.includes("LIMITED") || upperName.includes("LTD")) {
    return "Public Limited";
  }
  if (upperName.includes("LLP") || upperName.includes("LIMITED LIABILITY PARTNERSHIP")) {
    return "LLP";
  }
  if (upperName.includes("PARTNERSHIP") || upperName.includes("& CO") || upperName.includes("& ASSOCIATES")) {
    return "Partnership";
  }
  if (upperName.includes("TRUST")) {
    return "Trust";
  }
  if (upperName.includes("HUF")) {
    return "HUF";
  }

  // Check 4th letter of PAN (tax identity rule)
  if (panChar === "P" || category.toLowerCase().includes("individual")) {
    return "Individual";
  }
  if (panChar === "C") {
    return "Private Limited";
  }
  if (panChar === "F") {
    return "Partnership";
  }
  if (panChar === "T") {
    return "Trust";
  }
  if (panChar === "H") {
    return "HUF";
  }

  return "Private Limited";
}

export function ClientExcelImportDialog({
  open,
  onOpenChange,
  onSuccess,
}: ClientExcelImportDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<any[]>([]);

  // Reset state
  const resetState = () => {
    setFile(null);
    setParsing(false);
    setImporting(false);
    setValidationError(null);
    setParsedRows([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Download exact Excel template with all 19 columns
  const handleDownloadTemplate = () => {
    try {
      const wb = XLSX.utils.book_new();
      const wsData = [TEMPLATE_COLUMNS, ...SAMPLE_ROWS];
      const ws = XLSX.utils.aoa_to_sheet(wsData);

      // Set generous column widths
      ws["!cols"] = TEMPLATE_COLUMNS.map((col) => ({
        wch: Math.max(col.length + 4, 18),
      }));

      XLSX.utils.book_append_sheet(wb, ws, "Client Onboarding");
      XLSX.writeFile(wb, "Client_Onboarding_Template.xlsx");
      toast.success("Client onboarding template downloaded successfully.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to download template.");
    }
  };

  // Handle file selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFile(selected);
    setParsing(true);
    setValidationError(null);
    setParsedRows([]);

    try {
      const buffer = await selected.arrayBuffer();
      // cellDates: true automatically parses native Excel dates to Date objects
      const wb = XLSX.read(buffer, { type: "array", cellDates: true });

      const firstSheetName = wb.SheetNames[0];
      if (!firstSheetName) {
        throw new Error("Excel file contains no readable worksheets.");
      }

      const ws = wb.Sheets[firstSheetName];
      const rawJson = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: "" });

      if (rawJson.length === 0) {
        setValidationError("Excel file is empty. Please enter at least one client record.");
        setParsing(false);
        return;
      }

      // Check header row keys normalized
      const normalizeHeader = (str: string) =>
        str.toLowerCase().replace(/[^a-z0-9]/g, "");

      const detectedRawHeaders = Object.keys(rawJson[0]);
      const detectedNormalized = detectedRawHeaders.map(normalizeHeader);

      // Check missing required columns
      const missingRequired = REQUIRED_TEMPLATE_HEADERS.filter(
        (req) => !detectedNormalized.some((h) => h.includes(normalizeHeader(req)))
      );

      if (missingRequired.length > 0) {
        const errorMsg = `Excel not matching: The uploaded spreadsheet does not match the onboarding form template. Missing required column(s): ${missingRequired
          .map((h) => h.toUpperCase())
          .join(", ")}. Please use the exact template columns.`;
        setValidationError(errorMsg);
        toast.error("Excel not matching: Column header mismatch.");
        setParsing(false);
        return;
      }

      // Clean and map rows
      const validRows = rawJson
        .map((row, index) => {
          // Helper to extract values by candidate names
          const getVal = (candidates: string[]) => {
            for (const c of candidates) {
              const targetNorm = normalizeHeader(c);
              for (const [k, v] of Object.entries(row)) {
                if (normalizeHeader(k) === targetNorm) {
                  return v;
                }
              }
            }
            return "";
          };

          const sNo = String(getVal(["S.No", "sno", "sl no", "no"]) || index + 1).trim();
          const clientId = String(getVal(["Client ID", "clientid", "client code", "id"])).trim();
          const clientName = String(getVal(["Client Name", "clientname", "legal name", "name"])).trim();
          const reference = String(getVal(["Reference", "referencename", "nick name", "nickname"])).trim() || clientName;
          const category = String(getVal(["Category", "sector", "industry"])).trim() || "Commercial Client";
          const natureOfIncome = String(getVal(["Nature of Income", "income type", "nature of business"])).trim() || "Business";
          const rawStatus = String(getVal(["Client Status", "status"])).trim().toLowerCase();
          const clientStatus: ClientStatus =
            rawStatus.includes("inactive")
              ? "Inactive"
              : rawStatus.includes("hold") || rawStatus.includes("pending")
              ? "On Hold"
              : rawStatus.includes("archived")
              ? "Archived"
              : "Active";

          const mobile = String(getVal(["Mobile", "mobile no", "phone", "phone no"])).trim();
          const mailId = String(getVal(["Mail Id", "mailid", "email", "email id"])).trim();
          const rawAddress = String(getVal(["Address", "street address", "office address"])).trim();
          
          // CRITICAL: Robust date parsing for DOB / DOI
          const rawDobDoi = getVal(["DOB/DOI", "dob", "doi", "dob or incorporation date", "date of birth", "date of incorporation"]);
          const formattedDobDoi = parseExcelDate(rawDobDoi);

          const pan = String(getVal(["PAN", "pan no", "pan card"])).trim().toUpperCase();
          const fatherName = String(getVal(["Father Name", "father's name", "fathers name"])).trim();
          const bankAcNo = String(getVal(["Bank A/C No.", "bank a/c no", "bank ac no", "account number", "ac no"])).trim();
          const ifscCode = String(getVal(["IFSC Code", "ifsc"])).trim().toUpperCase();
          const accountType = String(getVal(["Account Type", "ac type", "type of account"])).trim() || "Current";
          const aadharNo = String(getVal(["Aadhar No.", "aadhar no", "aadhaar no", "aadhaar number", "aadhar"])).trim();
          const nameAsPerAadhar = String(getVal(["Name as per Aadhar", "name as per aadhaar"])).trim();
          const remarks = String(getVal(["Remarks", "notes", "internal instructions"])).trim();

          const constitution = inferConstitution(clientName, pan, category);

          // Extract pincode and city if present in address
          const pinMatch = rawAddress.match(/\b\d{6}\b/);
          const pinCode = pinMatch ? pinMatch[0] : "";
          const city = rawAddress.toLowerCase().includes("chennai")
            ? "Chennai"
            : rawAddress.toLowerCase().includes("bangalore")
            ? "Bangalore"
            : rawAddress.toLowerCase().includes("mumbai")
            ? "Mumbai"
            : "Chennai";

          return {
            sNo,
            clientId,
            clientName,
            reference,
            category,
            natureOfIncome,
            clientStatus,
            mobile,
            mailId,
            rawAddress,
            city,
            pinCode,
            dobDoi: formattedDobDoi,
            pan,
            fatherName,
            bankAcNo,
            ifscCode,
            accountType,
            aadharNo,
            nameAsPerAadhar,
            remarks,
            constitution,
          };
        })
        .filter((r) => r.clientName && r.pan);

      if (validRows.length === 0) {
        setValidationError(
          "Excel not matching: No rows with valid Client Name and PAN were found in the uploaded file."
        );
        toast.error("Excel not matching: No valid client records found.");
      } else {
        setParsedRows(validRows);
        toast.success(`✓ Excel validated successfully: ${validRows.length} client record(s) ready to import.`);
      }
    } catch (err: any) {
      setValidationError(err?.message || "Failed to parse the uploaded Excel file.");
      toast.error("Error reading Excel file. Please ensure it is a valid .xlsx or .xls file.");
    } finally {
      setParsing(false);
    }
  };

  // Perform bulk import into pmsStore
  const handlePerformImport = async () => {
    if (parsedRows.length === 0) return;

    setImporting(true);
    let count = 0;
    let firstAddedClient: any = null;

    try {
      for (const row of parsedRows) {
        const extraRegs: Array<{ type: string; value: string; status: "Active"; remarks?: string }> = [];
        
        // Add Aadhaar if present
        if (row.aadharNo) {
          extraRegs.push({
            type: "Aadhaar",
            value: row.aadharNo,
            remarks: row.nameAsPerAadhar ? `Name: ${row.nameAsPerAadhar}` : undefined,
            status: "Active",
          });
        }

        // Configure Bank Account
        const bankAccounts: any[] = [];
        if (row.bankAcNo) {
          bankAccounts.push({
            id: `bank-${Date.now()}-${count}`,
            client_id: "",
            bank_name: "Primary Bank Account",
            account_number: row.bankAcNo,
            account_holder_name: row.nameAsPerAadhar || row.clientName,
            ifsc_code: row.ifscCode || "",
            branch_name: "",
            account_type: row.accountType || "Current",
            is_primary: true,
          });
        }

        const clientData: any = {
          client_code: row.clientId || undefined,
          legal_name: row.clientName,
          client_name: row.clientName,
          reference_name: row.reference || row.clientName,
          nick_name: row.reference || row.clientName,
          folder_name: row.reference || row.clientName.split(" ")[0],
          constitution: row.constitution,
          category: row.category,
          nature_of_income: row.natureOfIncome,
          status: row.clientStatus,
          remarks: row.remarks || undefined,
          father_name: row.fatherName || undefined,
          aadhaar_no: row.aadharNo || undefined,
          aadhar_no: row.aadharNo || undefined,
          name_as_per_aadhar: row.nameAsPerAadhar || undefined,
          contact: {
            id: `cnt-${Date.now()}-${count}`,
            contact_person: row.clientName,
            designation: row.constitution === "Individual" ? "Proprietor / Client" : "Authorized Representative",
            mobile_number: row.mobile || "",
            email: row.mailId || "",
            is_primary: true,
          },
          contacts: [
            {
              id: `cnt-${Date.now()}-${count}`,
              contact_person: row.clientName,
              designation: row.constitution === "Individual" ? "Proprietor / Client" : "Authorized Representative",
              mobile_number: row.mobile || "",
              email: row.mailId || "",
              is_primary: true,
            },
          ],
          addresses: [
            {
              id: `addr-${Date.now()}-${count}`,
              address_type: "Registered",
              street_address: row.rawAddress || "",
              city: row.city || "Chennai",
              state: "Tamil Nadu",
              pin_code: row.pinCode || "",
              country: "India",
              is_primary: true,
            },
          ],
          registration: {
            id: `reg-${Date.now()}-${count}`,
            client_id: "",
            pan: row.pan,
            dob_or_doi: row.dobDoi || undefined,
            additional_registrations: extraRegs,
          },
          bank_accounts: bankAccounts,
        };

        const added = await pmsStore.addClient(clientData, { skipDefaultProject: true });
        if (!firstAddedClient) firstAddedClient = added;
        count++;
      }

      toast.success(`✓ Successfully imported ${count} client(s) with dates, KYC and banking details!`);
      onSuccess?.(count, firstAddedClient);
      resetState();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save imported clients to database.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) resetState();
        onOpenChange(val);
      }}
    >
      <DialogContent className="sm:max-w-[760px] p-0 overflow-hidden rounded-3xl border-slate-200 shadow-2xl">
        {/* Header */}
        <div className="bg-[#121324] px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-white tracking-tight">
                  Import Clients via Excel
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-300 font-medium">
                  Client 360 Onboarding &bull; Batch import KYC, DOB/DOI, PAN, Bank &amp; Contacts
                </DialogDescription>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
              className="h-8 px-3 text-xs font-bold rounded-xl bg-white/10 hover:bg-white/20 text-white border-white/20 gap-1.5 backdrop-blur-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Template</span>
            </Button>
          </div>
        </div>

        <div className="p-6 space-y-4 text-xs">
          {/* File Upload Zone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
              validationError
                ? "border-rose-300 bg-rose-50/50 hover:bg-rose-50"
                : parsedRows.length > 0
                ? "border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50"
                : "border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileChange}
              className="hidden"
            />
            {parsing ? (
              <div className="flex flex-col items-center justify-center gap-2 py-3 text-slate-500">
                <Loader2 className="h-7 w-7 text-indigo-600 animate-spin" />
                <span className="font-semibold text-xs">Validating Excel columns &amp; date formatting...</span>
              </div>
            ) : file ? (
              <div className="flex flex-col items-center justify-center gap-2 py-2">
                <div className="h-10 w-10 rounded-xl bg-white shadow-xs border border-slate-200 flex items-center justify-center text-emerald-600">
                  <FileCheck className="h-5 w-5" />
                </div>
                <div className="font-bold text-slate-900 text-sm">{file.name}</div>
                <span className="text-[11px] text-slate-500">
                  {(file.size / 1024).toFixed(1)} KB &bull; Click to choose another file
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 py-3">
                <div className="h-10 w-10 rounded-xl bg-white shadow-xs border border-slate-200 flex items-center justify-center text-indigo-600">
                  <Upload className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-slate-800 text-xs">
                    Click to browse or drop client Excel spreadsheet (.xlsx, .xls)
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Spreadsheet must match the 19 onboarding form columns
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Validation Error Message */}
          {validationError && (
            <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-900 space-y-1.5 animate-in fade-in">
              <div className="flex items-center gap-2 font-bold text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Excel Not Matching Template</span>
              </div>
              <p className="text-[11px] leading-relaxed text-rose-800">{validationError}</p>
              <div className="pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadTemplate}
                  className="h-7 text-[11px] font-bold rounded-lg border-rose-300 bg-white text-rose-800 hover:bg-rose-100"
                >
                  <Download className="h-3 w-3 mr-1" />
                  Download Correct Template (.xlsx)
                </Button>
              </div>
            </div>
          )}

          {/* Parsed Rows Preview */}
          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-800 text-xs">
                <span className="flex items-center gap-1.5 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {parsedRows.length} Client(s) Validated &amp; Ready
                </span>
                <span className="text-slate-400 font-normal text-[11px]">Dates &amp; columns parsed successfully</span>
              </div>

              <div className="max-h-56 overflow-y-auto rounded-2xl border border-slate-200 divide-y divide-slate-100 bg-white shadow-2xs">
                {parsedRows.slice(0, 5).map((row, idx) => (
                  <div key={idx} className="p-3 flex items-start justify-between text-xs hover:bg-slate-50/80 gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-slate-400">#{row.sNo}</span>
                        <div className="font-bold text-slate-900 truncate">{row.clientName}</div>
                        {row.clientId && (
                          <Badge variant="outline" className="text-[10px] font-mono text-blue-700 border-blue-200 bg-blue-50/50">
                            {row.clientId}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-[10px] font-semibold">
                          {row.constitution}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span className="font-mono font-medium text-slate-700">
                          PAN: <b className="text-slate-900">{row.pan}</b>
                        </span>
                        {row.dobDoi && (
                          <span className="flex items-center gap-1 text-emerald-700 font-medium">
                            <Calendar className="h-3 w-3" />
                            DOB/DOI: <b className="font-mono">{row.dobDoi}</b>
                          </span>
                        )}
                        {row.mobile && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3 text-slate-400" />
                            {row.mobile}
                          </span>
                        )}
                        {row.mailId && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3 text-slate-400" />
                            {row.mailId}
                          </span>
                        )}
                        {row.bankAcNo && (
                          <span className="flex items-center gap-1 font-mono text-slate-600">
                            <CreditCard className="h-3 w-3 text-slate-400" />
                            A/C: {row.bankAcNo.slice(-4).padStart(row.bankAcNo.length, "•")}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        row.clientStatus === "Active"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {row.clientStatus}
                    </span>
                  </div>
                ))}
                {parsedRows.length > 5 && (
                  <div className="p-2.5 text-center text-[11px] text-slate-500 font-medium bg-slate-50">
                    + {parsedRows.length - 5} more validated client records
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Exact Columns Guide */}
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-[11px] text-slate-600 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">19 Required Onboarding Columns:</span>
              <span className="text-[10px] text-slate-500">Auto-formats dates (YYYY-MM-DD, DD/MM/YYYY)</span>
            </div>
            <div className="flex flex-wrap gap-1 text-[10px] font-mono">
              {TEMPLATE_COLUMNS.map((col, cIdx) => (
                <span
                  key={cIdx}
                  className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-medium"
                >
                  {col}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              resetState();
              onOpenChange(false);
            }}
            className="rounded-xl text-xs font-bold"
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={handlePerformImport}
            disabled={parsedRows.length === 0 || importing}
            className={`rounded-xl text-xs font-bold gap-2 px-5 transition-all ${
              parsedRows.length > 0 && !importing
                ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20"
                : "bg-slate-300 text-slate-500 cursor-not-allowed"
            }`}
          >
            {importing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Importing Clients...</span>
              </>
            ) : (
              <>
                <FileCheck className="h-4 w-4" />
                <span>Import {parsedRows.length > 0 ? `${parsedRows.length} Client(s)` : "Data"}</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
