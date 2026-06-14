import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { fees } from "../../api/endpoints";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import useAuthStore from "../../store/authStore";

const FeePortal = () => {
  const { user } = useAuthStore();
  const [balances, setBalances] = useState([]);
  const [structures, setStructures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Admin states
  const [programCode, setProgramCode] = useState("");
  const [semester, setSemester] = useState("");
  const [tuitionFee, setTuitionFee] = useState("");
  const [examFee, setExamFee] = useState("");
  const [otherCharges, setOtherCharges] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [finePerDay, setFinePerDay] = useState("50");

  useEffect(() => {
    loadFeeDetails();
  }, []);

  const loadFeeDetails = async () => {
    setLoading(true);
    try {
      const balRes = await fees.getBalances();
      setBalances(balRes.data?.data || []);

      if (user?.role === "ADMIN") {
        const structRes = await fees.getStructures();
        setStructures(structRes.data?.data || []);
      }
    } catch (err) {
      setError("Failed to load fee information.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStructure = async (e) => {
    e.preventDefault();
    try {
      await fees.createStructure({
        programCode,
        semester: Number(semester),
        tuitionFee: Number(tuitionFee),
        examFee: Number(examFee || 0),
        otherCharges: Number(otherCharges || 0),
        dueDate,
        finePerDay: Number(finePerDay)
      });
      alert("Fee structure created successfully.");
      setProgramCode("");
      setSemester("");
      setTuitionFee("");
      setExamFee("");
      setOtherCharges("");
      setDueDate("");
      loadFeeDetails();
    } catch (err) {
      setError("Failed to create fee structure.");
    }
  };

  const handleSimulatePayment = async (feeStructureId, netAmount) => {
    if (netAmount <= 0) return;
    try {
      await fees.recordPayment({
        studentId: user?.studentProfile,
        feeStructureId,
        amountPaid: netAmount,
        paymentMethod: "UPI"
      });
      alert("Simulated payment recorded successfully!");
      loadFeeDetails();
    } catch (err) {
      setError("Failed to record payment.");
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400">Loading fee portal...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-100">Fee Management Portal</h1>
        <p className="text-slate-400 mt-1">Check dues status, outstanding fines, and track payment transactions</p>
      </div>

      {error && <Alert type="error" title="Error">{error}</Alert>}

      {/* Student fee summary + dues */}
      {user?.role === "STUDENT" && (
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-slate-200">Your Fee Summary</h2>

          {balances.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              </div>
              <p className="text-slate-300 font-semibold">No Pending Fee Dues</p>
              <p className="text-slate-500 text-sm mt-1">Your account is fully up to date. No outstanding payments found.</p>
            </div>
          ) : (
            balances.map(bal => {
              const subtotal = bal.calculation?.subtotal || 0;
              const amountPaid = bal.calculation?.amountPaid || 0;
              const outstanding = bal.calculation?.netOutstanding || 0;
              const fine = bal.calculation?.accruedFine || 0;
              const isPaid = outstanding === 0;

              return (
                <div key={bal.feeStructure?._id} className="space-y-4">
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
                      <p className="text-xs text-slate-500 uppercase font-semibold tracking-wider">Total Fee</p>
                      <p className="text-xl font-extrabold text-slate-100 mt-1">₹{subtotal.toLocaleString()}</p>
                      <p className="text-xs text-slate-600 mt-0.5">Sem {bal.feeStructure?.semester}</p>
                    </div>
                    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
                      <p className="text-xs text-slate-500 uppercase font-semibold tracking-wider">Amount Paid</p>
                      <p className="text-xl font-extrabold text-emerald-400 mt-1">₹{amountPaid.toLocaleString()}</p>
                      <p className="text-xs text-slate-600 mt-0.5">Verified payments</p>
                    </div>
                    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
                      <p className="text-xs text-slate-500 uppercase font-semibold tracking-wider">Outstanding</p>
                      <p className={`text-xl font-extrabold mt-1 ${outstanding > 0 ? "text-red-400" : "text-emerald-400"}`}>
                        ₹{outstanding.toLocaleString()}
                      </p>
                      {fine > 0 && <p className="text-xs text-red-400 mt-0.5">Incl. ₹{fine} fine</p>}
                      {fine === 0 && <p className="text-xs text-slate-600 mt-0.5">No late fine</p>}
                    </div>
                    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
                      <p className="text-xs text-slate-500 uppercase font-semibold tracking-wider">Status</p>
                      <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold ${isPaid ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-red-500/20 text-red-400 border border-red-500/30"}`}>
                        {isPaid ? "FULLY PAID" : "PAYMENT DUE"}
                      </span>
                      <p className="text-xs text-slate-600 mt-1">Due: {new Date(bal.feeStructure?.dueDate).toLocaleDateString()}</p>
                    </div>
                  </div>

                  {/* Full Balance Detail Card */}
                  <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-lg font-bold text-slate-100">Semester {bal.feeStructure?.semester} — Fee Breakdown</h3>
                          <p className="text-sm text-slate-400 mt-0.5">Due Date: {new Date(bal.feeStructure?.dueDate).toLocaleDateString()}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm pt-2 border-t border-slate-800">
                        <div>
                          <span className="text-slate-400 block text-xs">Tuition + Exam + Other</span>
                          <span className="text-slate-200 font-bold">₹{subtotal.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-xs">Accrued Late Fine</span>
                          <span className="text-red-400 font-bold">₹{fine.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-xs">Total Amount Paid</span>
                          <span className="text-emerald-400 font-bold">₹{amountPaid.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-xs">Net Outstanding</span>
                          <span className={`font-extrabold text-base ${outstanding > 0 ? "text-red-400" : "text-emerald-400"}`}>₹{outstanding.toLocaleString()}</span>
                        </div>
                      </div>

                      {outstanding > 0 && (
                        <div className="border-t border-slate-800 pt-4 flex justify-end">
                          <Button variant="primary" onClick={() => handleSimulatePayment(bal.feeStructure?._id, outstanding)}>
                            Pay Outstanding — ₹{outstanding.toLocaleString()}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              );
            })
          )}
        </div>
      )}


      {/* Admin Fee setup */}
      {user?.role === "ADMIN" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-lg font-bold text-slate-200">Configured Fee Structures</h2>
            {structures.length === 0 ? (
              <p className="text-slate-500">No fee structures configured yet.</p>
            ) : (
              <div className="space-y-4">
                {structures.map(st => (
                  <Card key={st._id} className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
                    <CardContent className="pt-4 flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-slate-200">{st.programCode} (Sem {st.semester})</h4>
                        <p className="text-xs text-slate-400 mt-0.5">Base Fee: INR {st.tuitionFee} | Fine: INR {st.finePerDay}/day</p>
                      </div>
                      <span className="text-sm text-slate-300 font-medium">Due {new Date(st.dueDate).toLocaleDateString()}</span>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
            <CardHeader>
              <CardTitle>Configure Semester Fees</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateStructure} className="space-y-4">
                <Input label="Program Code" placeholder="E.g., BTECH_CSE" value={programCode} onChange={e => setProgramCode(e.target.value)} required />
                <Input label="Semester" type="number" value={semester} onChange={e => setSemester(e.target.value)} required />
                <Input label="Tuition Fee (INR)" type="number" value={tuitionFee} onChange={e => setTuitionFee(e.target.value)} required />
                <div className="grid grid-cols-2 gap-4">
                  <Input label="Exam Fee" type="number" value={examFee} onChange={e => setExamFee(e.target.value)} />
                  <Input label="Other Charges" type="number" value={otherCharges} onChange={e => setOtherCharges(e.target.value)} />
                </div>
                <Input label="Due Date" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} required />
                <Input label="Fine Per Day (INR)" type="number" value={finePerDay} onChange={e => setFinePerDay(e.target.value)} required />
                <Button type="submit" variant="primary">Configure Fee</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default FeePortal;
