import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import fireAlertService from "../../services/fireAlertService";
import toast from "react-hot-toast";
import {
  RefreshCw,
  AlertCircle,
  Smartphone,
  Bell,
  Mail,
  Download,
  Loader2,
  Eye,
  Send,
  X,
  Satellite,
  Flame,
  ExternalLink,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from "lucide-react";

const FireAlerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filtres
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "pending" | "sent"
  const [searchFilter, setSearchFilter] = useState("");
  const [dateFilterMode, setDateFilterMode] = useState("all"); // "all" | "today" | "single" | "range"
  const [dateFilter, setDateFilter] = useState(""); // YYYY-MM-DD
  const [startDate, setStartDate] = useState(""); // YYYY-MM-DD
  const [endDate, setEndDate] = useState(""); // YYYY-MM-DD

  // Modals et actions
  const [selectedAlertForDetails, setSelectedAlertForDetails] = useState(null);
  const [dispatchModalAlert, setDispatchModalAlert] = useState(null); // alerte unique ou "all"
  const [dispatchChannel, setDispatchChannel] = useState("sms");
  const [dispatchRecipient, setDispatchRecipient] = useState("");
  const [processingDispatch, setProcessingDispatch] = useState(false);

  // Modal test SMS direct
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testPhone, setTestPhone] = useState("");
  const [testMessage, setTestMessage] = useState(
    "SmartSahaBio : alerte incendie opérationnelle via Befiana Cloud (SMSko) !"
  );
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const handleSendTestSms = async (e) => {
    e.preventDefault();
    if (!testPhone || !testPhone.trim()) {
      toast.error("Veuillez saisir un numéro de téléphone (ex: 0341234567).");
      return;
    }
    try {
      setSendingTest(true);
      setTestResult(null);
      const res = await fireAlertService.testFireAlertSms(testPhone.trim(), testMessage);
      if (res?.success) {
        toast.success("SMS de test envoyé avec succès via Befiana SMSko !");
        setTestResult({
          success: true,
          data: res?.data,
        });
      } else {
        const errMsg = res?.data?.error || "Échec de l'envoi du SMS de test.";
        toast.error(errMsg);
        setTestResult({
          success: false,
          error: errMsg,
        });
      }
    } catch (err) {
      const errMsg = err?.response?.data?.error || err.message;
      toast.error(`Erreur SMS : ${errMsg}`);
      setTestResult({
        success: false,
        error: errMsg,
      });
    } finally {
      setSendingTest(false);
    }
  };

  const loadAlerts = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await fireAlertService.getFireAlerts();
      setAlerts(result.data || []);
    } catch (err) {
      console.error(
        "Erreur récupération alertes :",
        err.response?.data || err.message
      );
      setError(
        err.response?.data?.error ||
          "Impossible de charger le journal des alertes."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  // Déclenchement de l'envoi d'une alerte ou de toutes les alertes
  const handleOpenDispatchModal = (alertOrAll) => {
    setDispatchModalAlert(alertOrAll);
    setDispatchChannel("sms");
    const defaultPhone =
      alertOrAll === "all"
        ? ""
        : alertOrAll?.recipient ||
          alertOrAll?.parcels?.farmers?.phone ||
          "";
    setDispatchRecipient(defaultPhone);
  };

  const handleConfirmDispatch = async (e) => {
    e.preventDefault();
    try {
      setProcessingDispatch(true);

      if (dispatchModalAlert === "all") {
        await fireAlertService.sendAllFireAlerts(
          dispatchRecipient || null,
          dispatchChannel
        );
        toast.success("Toutes les alertes en attente ont été diffusées !");
      } else {
        await fireAlertService.sendFireAlert(
          dispatchModalAlert.uuid,
          dispatchRecipient || null,
          dispatchChannel
        );
        toast.success("Alerte transmise et archivée avec succès !");
      }

      setDispatchModalAlert(null);
      await loadAlerts();
    } catch (err) {
      console.error("Erreur diffusion :", err);
      toast.error(
        err?.response?.data?.error || "Erreur lors de la diffusion de l'alerte."
      );
    } finally {
      setProcessingDispatch(false);
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    const listToExport = filteredAlerts.length > 0 ? filteredAlerts : alerts;
    if (listToExport.length === 0) return;

    const headers = [
      "ID Alerte",
      "ID Parcelle",
      "Nom Parcelle",
      "Distance (m)",
      "Zone tampon (m)",
      "Canal",
      "Destinataire",
      "Statut",
      "Date de détection",
      "Date d'envoi",
    ];

    const rows = listToExport.map((a) => [
      a.uuid || "",
      a.parcel_id || "",
      a.parcels?.name || "",
      a.distance_m || "",
      a.radius_m || "",
      a.alert_type || "",
      a.recipient || "",
      a.status || "",
      a.created_at || "",
      a.sent_at || "",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(";"), ...rows.map((e) => e.join(";"))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `journal_alertes_feux_smartsaha.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusLabel = (status) => {
    const labels = {
      pending: "En attente",
      sent: "Transmise",
      failed: "Échec",
    };
    return labels[status] || status;
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "sent":
        return "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60";
      case "pending":
        return "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60";
      case "failed":
        return "bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800/60";
      default:
        return "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700";
    }
  };

  // Récupère les dates de détection (format YYYY-MM-DD local)
  const getAlertDetectionDates = (alert) => {
    const dates = [];
    [alert.created_at, alert.fire_detections?.detected_at].forEach((raw) => {
      if (!raw) return;
      try {
        const d = new Date(raw);
        if (!isNaN(d.getTime())) {
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, "0");
          const day = String(d.getDate()).padStart(2, "0");
          dates.push(`${year}-${month}-${day}`);
        }
      } catch {}
    });
    return dates;
  };

  // Filtrage
  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      const matchesStatus =
        statusFilter === "all" || alert.status === statusFilter;

      const term = searchFilter.toLowerCase().trim();
      const matchesSearch =
        !term ||
        (alert.parcel_id && alert.parcel_id.toLowerCase().includes(term)) ||
        (alert.parcels?.name &&
          alert.parcels.name.toLowerCase().includes(term)) ||
        (alert.recipient && alert.recipient.toLowerCase().includes(term));

      if (!matchesStatus || !matchesSearch) return false;

      // Filtre par date de détection
      if ((dateFilterMode === "single" || dateFilterMode === "today") && dateFilter) {
        const dates = getAlertDetectionDates(alert);
        if (!dates.includes(dateFilter)) return false;
      } else if (dateFilterMode === "range") {
        const dates = getAlertDetectionDates(alert);
        if (dates.length === 0) return false;
        const inRange = dates.some((d) => {
          if (startDate && d < startDate) return false;
          if (endDate && d > endDate) return false;
          return true;
        });
        if (!inRange) return false;
      }

      return true;
    });
  }, [alerts, statusFilter, searchFilter, dateFilterMode, dateFilter, startDate, endDate]);

  // Pagination (10 par page)
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, searchFilter, dateFilterMode, dateFilter, startDate, endDate]);

  const totalPages = Math.ceil(filteredAlerts.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(Math.max(currentPage, 1), totalPages);

  const paginatedAlerts = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * itemsPerPage;
    return filteredAlerts.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAlerts, safeCurrentPage, itemsPerPage]);

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (safeCurrentPage <= 4) {
      return [1, 2, 3, 4, 5, "...", totalPages];
    }
    if (safeCurrentPage >= totalPages - 3) {
      return [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, "...", safeCurrentPage - 1, safeCurrentPage, safeCurrentPage + 1, "...", totalPages];
  };

  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, filteredAlerts.length);

  const totalCount = alerts.length;
  const pendingCount = alerts.filter((a) => a.status === "pending").length;
  const sentCount = alerts.filter((a) => a.status === "sent").length;
  const impactedParcelsCount = new Set(
    alerts.map((a) => a.parcel_id).filter(Boolean)
  ).size;

  return (
    <div className="space-y-6 p-6">
      {/* ========================================================
          EN-TÊTE DE LA PAGE
      ======================================================== */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link
              to="/fires"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              ← Retour à la carte interactive de surveillance
            </Link>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
            Journal des alertes incendie
          </h1>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-slate-400">
            Historique complet, horodaté et auditable des alertes déclenchées à proximité
            des parcelles agricoles enregistrées.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setTestModalOpen(true);
              setTestResult(null);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-slate-200 shadow-2xs transition hover:bg-gray-50 dark:hover:bg-slate-700"
          >
            <Send size={13} className="text-emerald-600 dark:text-emerald-400" />
            <span>Tester un envoi SMS</span>
          </button>

          {pendingCount > 0 && (
            <button
              type="button"
              onClick={() => handleOpenDispatchModal("all")}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow transition hover:bg-red-700"
            >
              <span>Diffuser les {pendingCount} alertes par SMS (Befiana SMSko)</span>
            </button>
          )}

          <button
            type="button"
            onClick={loadAlerts}
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-slate-200 shadow-sm transition hover:bg-gray-50 dark:hover:bg-slate-700"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-emerald-600" : ""} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* BANDEAU PASSERELLE SMS BEFIANA CLOUD (SMSko) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 px-4 py-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-2xs">
            <Smartphone size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-gray-900 dark:text-white">
                Passerelle SMS active : SMSko (Befiana Cloud)
              </span>
              {/* <span className="inline-flex items-center rounded-full bg-emerald-100 dark:bg-emerald-900/80 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                Opérationnel • Solde : 200 SMS
              </span> */}
            </div>
            <p className="text-gray-600 dark:text-slate-400 mt-0.5">
              Diffusion multi-opérateurs nationale (Telma, Orange, Airtel) vers les téléphones 2G/3G/4G des exploitants.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="https://www.befiana.cloud/workspace/74c1da22-a204-457a-975c-e7be630d2981/apps/smsko/home"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-semibold text-emerald-800 dark:text-emerald-300 shadow-2xs hover:bg-emerald-50 dark:hover:bg-slate-700 transition"
          >
            <span>Accéder à SMSko (Befiana)</span>
            <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      {/* ========================================================
          CARTES KPI / STATISTIQUES DU JOURNAL
      ======================================================== */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            Total des alertes
          </p>
          <p className="mt-2 text-3xl font-extrabold text-gray-900 dark:text-white">
            {loading ? "..." : totalCount}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">Historique complet archivé</p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            En attente d'envoi
          </p>
          <p
            className={`mt-2 text-3xl font-extrabold ${
              pendingCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-gray-900 dark:text-white"
            }`}
          >
            {loading ? "..." : pendingCount}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">Prêtes à être transmises</p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            Alertes transmises
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {loading ? "..." : sentCount}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">Diffusées aux destinataires</p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            Parcelles impactées
          </p>
          <p className="mt-2 text-3xl font-extrabold text-red-600 dark:text-red-400">
            {loading ? "..." : impactedParcelsCount}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">Parcelles ayant déclenché une alerte</p>
        </div>
      </div>

      {/* ========================================================
          BARRE DE FILTRES ET RECHERCHE
      ======================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          {/* Filtre statut */}
          <div className="inline-flex rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-1 text-xs font-semibold">
            {[
              { label: "Toutes", value: "all" },
              { label: `En attente (${pendingCount})`, value: "pending" },
              { label: `Transmises (${sentCount})`, value: "sent" },
            ].map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatusFilter(f.value)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  statusFilter === f.value
                    ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-sm"
                    : "text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Recherche */}
          <input
            type="text"
            placeholder="Rechercher par parcelle ou destinataire..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 px-3.5 py-1.5 text-xs focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
          />

          {/* Filtre Date de détection */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 px-3 py-1.5 text-xs">
            <Calendar size={13} className="text-gray-500 dark:text-slate-400 shrink-0" />
            <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 hidden xl:inline">
              Date détection :
            </span>
            <select
              value={dateFilterMode}
              onChange={(e) => {
                const mode = e.target.value;
                setDateFilterMode(mode);
                if (mode === "all") {
                  setDateFilter("");
                  setStartDate("");
                  setEndDate("");
                } else if (mode === "today") {
                  const now = new Date();
                  const y = now.getFullYear();
                  const m = String(now.getMonth() + 1).padStart(2, "0");
                  const d = String(now.getDate()).padStart(2, "0");
                  setDateFilter(`${y}-${m}-${d}`);
                }
              }}
              className="bg-transparent font-medium text-gray-700 dark:text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="all">Toutes les dates</option>
              <option value="today">Aujourd'hui</option>
              <option value="single">Date exacte</option>
              <option value="range">Intervalle (Du / Au)</option>
            </select>

            {(dateFilterMode === "single" || dateFilterMode === "today") && (
              <div className="flex items-center gap-1 pl-1.5 border-l border-gray-300 dark:border-slate-700">
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => {
                    setDateFilter(e.target.value);
                    if (dateFilterMode === "today") setDateFilterMode("single");
                  }}
                  className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-0.5 text-xs text-gray-800 dark:text-white focus:border-emerald-500 focus:outline-none"
                  title="Choisir la date de détection"
                />
                {dateFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setDateFilter("");
                      setDateFilterMode("all");
                    }}
                    className="cursor-pointer p-0.5 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
                    title="Effacer le filtre date"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            {dateFilterMode === "range" && (
              <div className="flex items-center gap-1.5 pl-1.5 border-l border-gray-300 dark:border-slate-700 text-xs text-gray-500 dark:text-slate-400">
                <span>Du</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-0.5 text-xs text-gray-800 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
                <span>au</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-0.5 text-xs text-gray-800 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
                {(startDate || endDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStartDate("");
                      setEndDate("");
                      setDateFilterMode("all");
                    }}
                    className="cursor-pointer p-0.5 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
                    title="Effacer l'intervalle"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {alerts.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-slate-200 shadow-sm transition hover:bg-gray-50 dark:hover:bg-slate-700"
          >
            <Download size={13} />
            <span>
              Exporter {filteredAlerts.length !== alerts.length ? `(${filteredAlerts.length})` : "le journal"} (CSV)
            </span>
          </button>
        )}
      </div>

      {/* ========================================================
          TABLEAU DU JOURNAL DES ALERTES
      ======================================================== */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        {loading ? (
          <div className="flex h-36 items-center justify-center text-sm text-gray-500 dark:text-slate-400">
            <Loader2 size={16} className="mr-2 animate-spin text-emerald-600" />
            Chargement du journal des alertes...
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-500 dark:text-slate-400 space-y-3">
            <p>
              {alerts.length === 0
                ? "Aucune alerte incendie enregistrée dans le journal. La surveillance continue en continu."
                : "Aucune alerte ne correspond à vos filtres actuels."}
            </p>
            {alerts.length > 0 &&
              (statusFilter !== "all" ||
                searchFilter ||
                dateFilter ||
                startDate ||
                endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
                    setSearchFilter("");
                    setDateFilterMode("all");
                    setDateFilter("");
                    setStartDate("");
                    setEndDate("");
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-gray-50 dark:hover:bg-slate-700 shadow-2xs transition"
                >
                  <RefreshCw size={12} />
                  <span>Réinitialiser tous les filtres</span>
                </button>
              )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/50 text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">
                  <th className="px-5 py-3.5">Parcelle concernée</th>
                  <th className="px-5 py-3.5">Distance du feu</th>
                  <th className="px-5 py-3.5">Zone tampon</th>
                  <th className="px-5 py-3.5">Canal</th>
                  <th className="px-5 py-3.5">Statut</th>
                  <th className="px-5 py-3.5">Date de détection</th>
                  <th className="px-5 py-3.5">Horodatage d'envoi</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {paginatedAlerts.map((alert) => (
                  <tr key={alert.uuid} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/60 transition">
                    <td className="px-5 py-4">
                      {alert.parcels?.name && (
                        <div className="text-xs font-bold text-gray-900 dark:text-white">
                          {alert.parcels.name}
                        </div>
                      )}
                      <div className="font-mono text-xs text-gray-600 dark:text-slate-400">
                        {alert.parcel_id}
                      </div>
                      {alert.parcels?.area_ha && (
                        <div className="text-[11px] text-gray-400 dark:text-slate-500">
                          Superficie : {Number(alert.parcels.area_ha).toFixed(3)} ha
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span className="font-semibold text-red-700 dark:text-red-400">
                        {Number(alert.distance_m).toFixed(0)} m
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-600 dark:text-slate-400">
                      {Number(alert.radius_m) / 1000} km
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-700 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1">
                          <Smartphone size={13} />
                          <span>SMS (Befiana SMSko)</span>
                        </span>
                      </span>
                      {alert.recipient && (
                        <div className="text-[11px] text-emerald-800 dark:text-emerald-400 font-mono font-semibold truncate max-w-[150px] mt-0.5 flex items-center gap-1">
                          <Smartphone size={11} className="shrink-0" />
                          <span>{alert.recipient}</span>
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadge(
                          alert.status
                        )}`}
                      >
                        {getStatusLabel(alert.status)}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-600 dark:text-slate-400">
                      {new Date(alert.created_at).toLocaleString("fr-FR")}
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-600 dark:text-slate-400">
                      {alert.sent_at ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          {new Date(alert.sent_at).toLocaleString("fr-FR")}
                        </span>
                      ) : (
                        <span className="text-gray-400 dark:text-slate-500 italic">Non transmis</span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedAlertForDetails(alert)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-gray-700 dark:text-slate-300 shadow-xs hover:bg-gray-50 dark:hover:bg-slate-700"
                        >
                          <Eye size={12} />
                          <span>Détails</span>
                        </button>

                        {alert.status === "pending" && (
                          <button
                            type="button"
                            onClick={() => handleOpenDispatchModal(alert)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
                          >
                            <Send size={12} />
                            <span>Transmettre</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pied de tableau : Contrôles de pagination (10 par page) */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-gray-100 dark:border-slate-800 px-5 py-3.5 bg-gray-50/50 dark:bg-slate-800/40">
            <div className="text-xs text-gray-500 dark:text-slate-400">
              {filteredAlerts.length > 0 ? (
                <span>
                  Affichage de <strong className="text-gray-800 dark:text-white">{startIndex + 1}</strong> à{" "}
                  <strong className="text-gray-800 dark:text-white">{endIndex}</strong> sur{" "}
                  <strong className="text-gray-800 dark:text-white">{filteredAlerts.length}</strong> alerte(s)
                </span>
              ) : (
                <span>Aucune alerte à afficher</span>
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                {/* Bouton Page précédente */}
                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={safeCurrentPage === 1}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 shadow-2xs transition hover:bg-gray-100 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                  title="Page précédente"
                  aria-label="Page précédente"
                >
                  <ChevronLeft size={16} />
                </button>

                {/* Numéros de page */}
                <div className="flex items-center gap-1">
                  {getPageNumbers().map((pageItem, idx) =>
                    pageItem === "..." ? (
                      <span key={`dots-${idx}`} className="px-1 text-xs text-gray-400 dark:text-slate-500">
                        ...
                      </span>
                    ) : (
                      <button
                        key={pageItem}
                        type="button"
                        onClick={() => setCurrentPage(pageItem)}
                        className={`h-8 min-w-[32px] cursor-pointer rounded-lg px-2 text-xs font-semibold transition ${
                          safeCurrentPage === pageItem
                            ? "bg-emerald-600 text-white shadow-2xs"
                            : "border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700"
                        }`}
                      >
                        {pageItem}
                      </button>
                    )
                  )}
                </div>

                {/* Bouton Page suivante */}
                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={safeCurrentPage === totalPages}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 shadow-2xs transition hover:bg-gray-100 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                  title="Page suivante"
                  aria-label="Page suivante"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </>
      )}
      </div>

      {/* ========================================================
          MODAL DE TRANSMISSION D'ALERTE
      ======================================================== */}
      {dispatchModalAlert && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                {dispatchModalAlert === "all"
                  ? `Diffuser les ${pendingCount} alertes en attente`
                  : "Transmettre l'alerte incendie"}
              </h3>
              <button
                type="button"
                onClick={() => setDispatchModalAlert(null)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-600 dark:hover:text-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleConfirmDispatch} className="space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-semibold uppercase tracking-wider text-gray-600 dark:text-slate-300">
                  Canal d'envoi
                </label>
                <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-3">
                  <Smartphone size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">
                      SMS direct aux agriculteurs (Befiana SMSko)
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-slate-400">
                      Routage immédiat par SMS vers Telma, Orange ou Airtel
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold uppercase tracking-wider text-gray-600 dark:text-slate-300">
                  Destinataire (optionnel)
                </label>
                <input
                  type="text"
                  placeholder="Email ou numéro de téléphone du producteur..."
                  value={dispatchRecipient}
                  onChange={(e) => setDispatchRecipient(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 px-3 py-2 text-xs text-gray-800 focus:border-emerald-500 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-gray-400 dark:text-slate-500">
                  Si non renseigné, l'alerte sera notifiée au producteur rattaché à la parcelle.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setDispatchModalAlert(null)}
                  className="cursor-pointer rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={processingDispatch}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 font-semibold text-white shadow transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {processingDispatch ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Envoi...</span>
                    </>
                  ) : (
                    <>
                      <Send size={13} />
                      <span>Confirmer la transmission</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL DE DÉTAILS COMPLETS DE L'ALERTE
      ======================================================== */}
      {selectedAlertForDetails && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Fiche détaillée de l'alerte incendie
              </h3>
              <button
                type="button"
                onClick={() => setSelectedAlertForDetails(null)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-600 dark:hover:text-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-gray-700 dark:text-slate-300">
              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800">
                <span className="text-gray-500 dark:text-slate-400">ID Unique Alerte :</span>
                <span className="font-mono text-gray-900 dark:text-slate-200">{selectedAlertForDetails.uuid}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800">
                <span className="text-gray-500 dark:text-slate-400">Parcelle :</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {selectedAlertForDetails.parcels?.name || selectedAlertForDetails.parcel_id}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800">
                <span className="text-gray-500 dark:text-slate-400">Distance métrique au foyer :</span>
                <strong className="text-red-700 dark:text-red-400">
                  {Number(selectedAlertForDetails.distance_m).toFixed(1)} mètres
                </strong>
              </div>

              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800">
                <span className="text-gray-500 dark:text-slate-400">Zone tampon configurée :</span>
                <span className="text-gray-900 dark:text-slate-200">{Number(selectedAlertForDetails.radius_m) / 1000} km</span>
              </div>

              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800">
                <span className="text-gray-500 dark:text-slate-400">Canal de transmission :</span>
                <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                  SMS (Befiana SMSko)
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800">
                <span className="text-gray-500 dark:text-slate-400">Statut de l'alerte :</span>
                <span
                  className={`inline-flex rounded-full border px-2 py-0.5 font-semibold ${getStatusBadge(
                    selectedAlertForDetails.status
                  )}`}
                >
                  {getStatusLabel(selectedAlertForDetails.status)}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800">
                <span className="text-gray-500 dark:text-slate-400">Date et heure de détection :</span>
                <span className="text-gray-900 dark:text-slate-200">
                  {new Date(selectedAlertForDetails.created_at).toLocaleString("fr-FR")}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800">
                <span className="text-gray-500 dark:text-slate-400">Date et heure d'envoi effectif :</span>
                <span className="text-gray-900 dark:text-slate-200">
                  {selectedAlertForDetails.sent_at
                    ? new Date(selectedAlertForDetails.sent_at).toLocaleString("fr-FR")
                    : "Non transmis"}
                </span>
              </div>

              {selectedAlertForDetails.fire_detections && (
                <div className="rounded-xl bg-gray-50 dark:bg-slate-800 p-3 space-y-1 mt-3 border border-gray-200 dark:border-slate-700">
                  <p className="font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
                    <Satellite size={14} className="text-emerald-600 dark:text-emerald-400" />
                    <span>Caractéristiques du foyer satellite :</span>
                  </p>
                  <p className="text-gray-600 dark:text-slate-300">
                    Satellite : {selectedAlertForDetails.fire_detections.satellite || "VIIRS"} — Puissance FRP :{" "}
                    <strong>{selectedAlertForDetails.fire_detections.frp || "N/A"} MW</strong>
                  </p>
                  <p className="text-gray-600 dark:text-slate-300">
                    Coordonnées : {selectedAlertForDetails.fire_detections.latitude},{" "}
                    {selectedAlertForDetails.fire_detections.longitude}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedAlertForDetails(null)}
                className="cursor-pointer rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL TEST D'ENVOI SMS (SMSko / Befiana Cloud)
      ======================================================== */}
      {testModalOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <Smartphone size={16} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Tester l'envoi de SMS (SMSko)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    Passerelle Befiana Cloud • 200 SMS disponibles
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTestModalOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-600 dark:hover:text-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSendTestSms} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-slate-300">
                  Numéro de téléphone destinataire <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 0341234567 ou +261341234567"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
                <p className="mt-1 text-[11px] text-gray-500 dark:text-slate-400">
                  Opérateurs acceptés : Telma (034/038), Orange (032/037), Airtel (033).
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-slate-300">
                  Message d'alerte à transmettre
                </label>
                <textarea
                  rows={3}
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-xs text-gray-900 dark:text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
                <div className="flex justify-between text-[11px] text-gray-400 mt-0.5">
                  <span>Standard 1 SMS (max 160 caractères)</span>
                  <span className={testMessage.length > 160 ? "text-amber-500 font-bold" : ""}>
                    {testMessage.length}/160
                  </span>
                </div>
              </div>

              {testResult && (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    testResult.success
                      ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
                      : "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300"
                  }`}
                >
                  <p className="font-bold flex items-center gap-1.5">
                    {testResult.success ? (
                      <>
                        <CheckCircle2 size={14} className="text-emerald-600" />
                        <span>SMS envoyé avec succès !</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle size={14} className="text-red-600" />
                        <span>Échec de l'envoi :</span>
                      </>
                    )}
                  </p>
                  {testResult.data && (
                    <p className="mt-1 font-mono text-[11px]">
                      ID Message : {testResult.data.message_id || "N/A"} • Destinataire : {testResult.data.recipient}
                    </p>
                  )}
                  {testResult.error && (
                    <p className="mt-1 text-[11px]">{testResult.error}</p>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setTestModalOpen(false)}
                  className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700"
                >
                  Fermer
                </button>

                <button
                  type="submit"
                  disabled={sendingTest}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {sendingTest ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Envoi en cours via SMSko...</span>
                    </>
                  ) : (
                    <>
                      <Send size={13} />
                      <span>Envoyer le SMS test</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FireAlerts;