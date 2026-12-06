import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import api from "../../services/api";
import {
  FileSearch,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Shield,
  User,
  ArrowRight,
  MessageSquare,
  Send,
  Check,
  Bell,
  RefreshCw,
  ClipboardList,
} from "lucide-react";

export default function AnalystDashboard() {
  const location = useLocation();
  const path = location.pathname;
  const isAlertsView = path.endsWith("/alerts");
  const isDisputesView = path.endsWith("/disputes");

  const [cases, setCases] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [disputesError, setDisputesError] = useState("");
  const [disputeAction, setDisputeAction] = useState(null);
  const [disputeResolution, setDisputeResolution] = useState("");
  const [disputeActionError, setDisputeActionError] = useState("");
  const [submittingDisputeId, setSubmittingDisputeId] = useState(null);
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [caseDetails, setCaseDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  const fetchCasesAndAlerts = async () => {
    setRefreshing(true);
    try {
      const [casesResult, alertsResult, disputesResult] = await Promise.allSettled([
        api.get("/cases?limit=25"),
        api.get("/cases/alerts/all?limit=50"),
        api.get("/disputes?limit=50"),
      ]);

      if (disputesResult.status === "fulfilled") {
        setDisputes(disputesResult.value.data.data.disputes);
        setDisputesError("");
      } else {
        console.error("Failed to load customer disputes", disputesResult.reason);
        setDisputesError("Could not load customer disputes. Refresh to try again.");
      }

      if (casesResult.status === "rejected") throw casesResult.reason;
      if (alertsResult.status === "rejected") throw alertsResult.reason;

      const casesRes = casesResult.value;
      const alertsRes = alertsResult.value;
      setCases(casesRes.data.data.cases);
      setAlerts(alertsRes.data.data.alerts);
      if (casesRes.data.data.cases.length > 0 && !selectedCaseId) {
        loadCaseDetails(casesRes.data.data.cases[0].id);
      }
    } catch (err) {
      console.error("Failed to load cases or alerts", err);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  const loadCaseDetails = async (id) => {
    setSelectedCaseId(id);
    setDetailsLoading(true);
    try {
      const res = await api.get(`/cases/${id}`);
      setCaseDetails(res.data.data);
    } catch (err) {
      console.error("Failed to load case details", err);
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    fetchCasesAndAlerts();
  }, []);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSubmittingAction(true);
    try {
      await api.post(`/cases/${selectedCaseId}/notes`, { content: noteText });
      setNoteText("");
      loadCaseDetails(selectedCaseId);
    } catch (err) {
      alert(err.response?.data?.error?.message || "Failed to add note");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleDecision = async (decision) => {
    if (!confirm(`Are you sure you want to mark this case as ${decision.toUpperCase()}?`)) return;
    setSubmittingAction(true);
    try {
      await api.post(`/cases/${selectedCaseId}/decision`, {
        decision,
        notes: `Analyst recorded decision as ${decision}`
      });
      await fetchCasesAndAlerts();
      loadCaseDetails(selectedCaseId);
    } catch (err) {
      alert(err.response?.data?.error?.message || "Failed to record decision");
    } finally {
      setSubmittingAction(false);
    }
  };

  const openDisputeAction = (dispute, status) => {
    setDisputeAction({ id: dispute.id, status });
    setDisputeResolution("");
    setDisputeActionError("");
  };

  const handleDisputeAction = async (event, dispute) => {
    event.preventDefault();
    if (!disputeAction || !disputeResolution.trim()) return;

    if (disputeAction.status === "resolved") {
      const willRefund = ["completed", "flagged"].includes(dispute.transaction_status);
      const amount = `${dispute.currency === "INR" ? "₹" : `${dispute.currency} `}${parseFloat(dispute.amount).toLocaleString("en-IN")}`;
      const confirmation = willRefund
        ? `Approve this dispute and credit ${amount} to the customer's demo account?`
        : `Approve this claim? The transaction is already ${dispute.transaction_status}, so no additional refund will be issued.`;
      if (!confirm(confirmation)) return;
    }

    setSubmittingDisputeId(dispute.id);
    setDisputeActionError("");
    try {
      const response = await api.patch(`/disputes/${dispute.id}/resolve`, {
        status: disputeAction.status,
        resolution: disputeResolution.trim(),
      });
      const updatedDispute = response.data.data;
      setDisputes((current) =>
        current.map((item) => item.id === dispute.id ? { ...item, ...updatedDispute } : item)
      );
      setDisputeAction(null);
      setDisputeResolution("");
    } catch (err) {
      setDisputeActionError(err.response?.data?.error?.message || "Could not update this dispute. Please try again.");
    } finally {
      setSubmittingDisputeId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </div>
    );
  }

  const openCasesCount = cases.filter((c) => c.status === "open" || c.status === "investigating").length;
  const resolvedCasesCount = cases.filter((c) => c.status === "resolved").length;
  const pendingDisputesCount = disputes.filter((dispute) =>
    ["submitted", "under_review"].includes(dispute.status)
  ).length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isDisputesView
              ? "Customer Dispute Inbox"
              : isAlertsView
              ? "Real-Time Security Alerts"
              : "Fraud Investigation Workspace"}
          </h1>
          <p className="text-sm text-gray-500">
            {isDisputesView
              ? "Review customer-submitted transaction disputes and verify who raised each claim."
              : isAlertsView
              ? "Surveillance feed of rule triggers, anomaly detections, and automated alerts"
              : "Priority case triage, hybrid risk scoring explanations, and decision recording"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isDisputesView ? (
            <div className="px-3.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center gap-2">
              <ClipboardList className="w-4 h-4" />
              {pendingDisputesCount} Pending Disputes
            </div>
          ) : (
            <>
              <div className="px-3.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                {openCasesCount} Active Investigations
              </div>
              <div className="px-3.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                {resolvedCasesCount} Resolved
              </div>
            </>
          )}
          <button
            onClick={fetchCasesAndAlerts}
            disabled={refreshing}
            aria-busy={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* VIEW: ALERTS FEED */}
      {isAlertsView ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
              Triggered System Alerts ({alerts.length})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 font-semibold uppercase bg-gray-50/50">
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Alert Title</th>
                  <th className="py-3 px-4">Description / Rule Trigger</th>
                  <th className="py-3 px-4">Transaction Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {alerts.map((al) => (
                  <tr key={al.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          al.severity === "CRITICAL"
                            ? "bg-rose-100 text-rose-800"
                            : al.severity === "HIGH"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {al.severity}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-900">{al.title}</td>
                    <td className="py-3.5 px-4 text-gray-600 max-w-sm">{al.description}</td>
                    <td className="py-3.5 px-4 font-bold text-gray-900">
                      ₹{parseFloat(al.amount).toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="capitalize text-xs font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-full">
                        {al.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-400 text-[11px] whitespace-nowrap">
                      {new Date(al.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : isDisputesView ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
              Customer Disputes ({disputes.length})
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Approving a charged transaction credits the customer’s demo account. Blocked or already reversed transactions are not refunded again. Record a note for every decision.
            </p>
          </div>

          {disputesError && (
            <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {disputesError}
            </p>
          )}

          {disputes.length === 0 && !disputesError ? (
            <p className="p-8 text-center text-sm text-gray-400">
              No customer disputes have been submitted.
            </p>
          ) : disputes.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-semibold uppercase bg-gray-50/50">
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Transaction</th>
                    <th className="py-3 px-4">Reason / Details</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-4">Review / Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {disputes.map((dispute) => {
                    const willRefund = ["completed", "flagged"].includes(dispute.transaction_status);
                    const canApprove = willRefund || ["blocked", "reversed"].includes(dispute.transaction_status);

                    return (
                    <tr key={dispute.id} className="hover:bg-gray-50/70">
                      <td className="py-3.5 px-4 font-mono text-gray-400">
                        {dispute.id.slice(0, 8)}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-white">
                          {dispute.customer_first} {dispute.customer_last}
                        </p>
                        <p className="mt-0.5 text-gray-400">{dispute.customer_email}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-white">{dispute.merchant_name}</p>
                        <p className="mt-0.5 text-gray-400">
                          {dispute.currency === "INR" ? "₹" : `${dispute.currency} `}
                          {parseFloat(dispute.amount).toLocaleString("en-IN")}
                        </p>
                        <p className="mt-0.5 capitalize text-gray-400">
                          Transaction {dispute.transaction_status}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-white">{dispute.reason}</p>
                        <p className="mt-0.5 max-w-sm text-gray-400">
                          {dispute.description || "No additional details provided."}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 font-semibold capitalize ${
                          dispute.status === "resolved"
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                            : dispute.status === "rejected"
                            ? "border-red-500/30 bg-red-500/10 text-red-700"
                            : "border-[#a3e635]/40 bg-[#a3e635]/10 text-gray-900"
                        }`}>
                          {dispute.status}
                        </span>
                        {dispute.resolution && (
                          <p className="mt-1 max-w-xs text-gray-500">{dispute.resolution}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-3.5 px-4 text-gray-400">
                        {new Date(dispute.created_at).toLocaleString()}
                      </td>
                      <td className="min-w-[260px] py-3.5 px-4">
                        {["submitted", "under_review"].includes(dispute.status) ? (
                          disputeAction?.id === dispute.id ? (
                            <form onSubmit={(event) => handleDisputeAction(event, dispute)} className="space-y-2">
                              <label htmlFor={`dispute-note-${dispute.id}`} className="block font-medium text-gray-700">
                                {disputeAction.status === "resolved" ? "Approval note" : "Reason for rejection"}
                              </label>
                              <textarea
                                id={`dispute-note-${dispute.id}`}
                                value={disputeResolution}
                                onChange={(event) => setDisputeResolution(event.target.value)}
                                maxLength={1000}
                                required
                                rows={3}
                                disabled={submittingDisputeId === dispute.id}
                                placeholder="Explain the decision for the customer"
                                className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-gray-800 outline-none focus:border-lime-600 focus:ring-1 focus:ring-lime-600"
                              />
                              {disputeActionError && (
                                <p role="alert" className="text-red-700">{disputeActionError}</p>
                              )}
                              {disputeAction.status === "resolved" && (
                                <p className="text-amber-700">
                                  {willRefund
                                    ? "This will refund the amount to the demo account."
                                    : `No additional refund will be issued because this transaction is ${dispute.transaction_status}.`}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="submit"
                                  disabled={submittingDisputeId === dispute.id || !disputeResolution.trim() || (disputeAction.status === "resolved" && !canApprove)}
                                  className={`rounded-md px-2.5 py-1.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                                    disputeAction.status === "resolved" ? "bg-emerald-700 hover:bg-emerald-800" : "bg-red-700 hover:bg-red-800"
                                  }`}
                                >
                                  {submittingDisputeId === dispute.id
                                    ? "Saving..."
                                    : disputeAction.status === "resolved"
                                    ? willRefund ? "Approve & refund" : "Approve claim"
                                    : "Reject dispute"}
                                </button>
                                <button
                                  type="button"
                                  disabled={submittingDisputeId === dispute.id}
                                  onClick={() => {
                                    setDisputeAction(null);
                                    setDisputeActionError("");
                                  }}
                                  className="rounded-md border border-gray-300 px-2.5 py-1.5 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={!canApprove}
                                onClick={() => openDisputeAction(dispute, "resolved")}
                                className="rounded-md bg-emerald-700 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {willRefund ? "Approve & refund" : "Approve claim"}
                              </button>
                              <button
                                type="button"
                                onClick={() => openDisputeAction(dispute, "rejected")}
                                className="rounded-md border border-red-300 px-2.5 py-1.5 font-semibold text-red-700 hover:bg-red-50"
                              >
                                Reject
                              </button>
                            </div>
                          )
                        ) : (
                          <p className="text-gray-500">
                            {dispute.resolved_at
                              ? `Decided ${new Date(dispute.resolved_at).toLocaleString()}`
                              : "No further action available"}
                          </p>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : (
        /* VIEW: CASES WORKSPACE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Col: Case Queue (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-[760px]">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider">
                Priority Case Queue ({cases.length})
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
              {cases.length === 0 ? (
                <p className="p-6 text-sm text-gray-400 text-center">No cases found in queue.</p>
              ) : (
                cases.map((c) => {
                  const isSelected = c.id === selectedCaseId;
                  return (
                    <div
                      key={c.id}
                      onClick={() => loadCaseDetails(c.id)}
                      className={`p-4 cursor-pointer transition-all ${
                        isSelected
                          ? "bg-blue-50/70 border-l-4 border-blue-600"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-bold text-gray-800">{c.case_number}</span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            c.priority === "CRITICAL"
                              ? "bg-rose-100 text-rose-800"
                              : c.priority === "HIGH"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {c.priority}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-gray-900 truncate">{c.title}</p>

                      <div className="flex items-center justify-between text-xs text-gray-500 mt-2">
                        <span className="font-semibold text-gray-900">
                          ₹{parseFloat(c.amount).toLocaleString("en-IN")}
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-red-600">
                          Risk Score: {c.risk_score || "N/A"}/100
                        </span>
                        <span className="capitalize text-gray-400 text-[11px]">{c.status}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Col: Deep Investigation Workspace (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col h-[760px] overflow-y-auto">
            {detailsLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
              </div>
            ) : !caseDetails ? (
              <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
                Select a case from the queue to investigate.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Header */}
                <div className="border-b border-gray-100 pb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                      {caseDetails.case.case_number}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${
                        caseDetails.case.status === "resolved"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      Status: {caseDetails.case.status}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 mt-1">
                    {caseDetails.case.title}
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Customer: {caseDetails.case.customer_first} {caseDetails.case.customer_last} ({caseDetails.case.customer_email})
                  </p>
                </div>

                {/* Risk Assessment Score Card */}
                <div className="p-4 bg-slate-900 text-white rounded-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
                        Hybrid Risk Assessment
                      </p>
                      <p className="text-3xl font-extrabold mt-1 text-white">
                        {caseDetails.case.risk_score}
                        <span className="text-sm font-normal text-slate-400"> / 100</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          caseDetails.case.risk_level === "CRITICAL"
                            ? "bg-rose-500 text-white"
                            : caseDetails.case.risk_level === "HIGH"
                            ? "bg-amber-500 text-slate-900"
                            : "bg-emerald-500 text-slate-900"
                        }`}
                      >
                        {caseDetails.case.risk_level} RISK
                      </span>
                      <p className="text-xs text-slate-400 mt-1.5">
                        ML Prob: {((caseDetails.case.model_probability || 0) * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>

                {/* Triggered Rules & Anomaly Signals */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Detection Signals & Triggered Rules
                  </h3>
                  {caseDetails.case.triggered_rules && caseDetails.case.triggered_rules.length > 0 ? (
                    <div className="space-y-2">
                      {caseDetails.case.triggered_rules.map((r, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-lg bg-rose-50/80 border border-rose-200/80 flex items-start gap-2.5"
                        >
                          <Shield className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-rose-900">{r.rule_name}</p>
                            <p className="text-xs text-rose-700 mt-0.5">{r.reason}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">No static rules triggered.</p>
                  )}
                </div>

                {/* Transaction Context */}
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">
                    Transaction Metadata
                  </h3>
                  <div className="grid grid-cols-2 gap-y-2.5 text-xs">
                    <div>
                      <span className="text-gray-400">Amount:</span>{" "}
                      <span className="font-semibold text-gray-900">
                        ₹{parseFloat(caseDetails.case.amount).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Payment:</span>{" "}
                      <span className="font-semibold capitalize text-gray-900">
                        {caseDetails.case.payment_method}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Velocity (1h):</span>{" "}
                      <span className="font-semibold text-gray-900">
                        {caseDetails.case.velocity_last_hour} txns
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">New Device:</span>{" "}
                      <span className="font-semibold text-gray-900">
                        {caseDetails.case.is_new_device ? "Yes (Unrecognized)" : "No"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Case Decision Actions (If not resolved) */}
                {caseDetails.case.status !== "resolved" ? (
                  <div className="p-4 bg-blue-50/60 border border-blue-200/80 rounded-xl space-y-3">
                    <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                      Record Investigation Decision
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => handleDecision("legitimate")}
                        disabled={submittingAction}
                        className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs transition disabled:opacity-50"
                      >
                        Legitimate
                      </button>
                      <button
                        onClick={() => handleDecision("suspected_fraud")}
                        disabled={submittingAction}
                        className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-lg text-xs transition disabled:opacity-50"
                      >
                        Suspected Fraud
                      </button>
                      <button
                        onClick={() => handleDecision("confirmed_fraud")}
                        disabled={submittingAction}
                        className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-lg text-xs transition disabled:opacity-50"
                      >
                        Confirmed Fraud
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                    <span className="font-bold">Case Decision:</span>{" "}
                    <span className="uppercase font-semibold tracking-wide">
                      {caseDetails.case.decision}
                    </span>
                  </div>
                )}

                {/* Timeline / Notes */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Investigation Timeline & Notes ({caseDetails.notes.length})
                  </h3>

                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {caseDetails.notes.map((n) => (
                      <div key={n.id} className="p-2.5 bg-gray-50 rounded-lg text-xs border border-gray-100">
                        <div className="flex items-center justify-between text-[11px] text-gray-400 mb-1">
                          <span className="font-semibold text-gray-700">
                            {n.first_name} {n.last_name} ({n.role})
                          </span>
                          <span>{new Date(n.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>
                        <p className="text-gray-800">{n.content}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddNote} className="flex gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Add an investigation note..."
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submittingAction || !noteText.trim()}
                      className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50 flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Note
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
