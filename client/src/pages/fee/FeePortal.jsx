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

      {/* Outstanding dues for Student */}
      {user?.role === "STUDENT" && (
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-slate-200">Your Current Academic Dues</h2>
          {balances.length === 0 ? (
            <p className="text-slate-500">No outstanding fee dues found for your current semester.</p>
          ) : (
            balances.map(bal => (
              <Card key={bal.feeStructure?._id} className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
                <CardContent className="pt-6 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xl font-bold text-slate-100">Semester {bal.feeStructure?.semester} Fees</h3>
                      <p className="text-sm text-slate-400 mt-0.5">Due Date: {new Date(bal.feeStructure?.dueDate).toLocaleDateString()}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      bal.calculation?.netOutstanding === 0 ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                    }`}>
                      {bal.calculation?.netOutstanding === 0 ? "PAID" : "DUE"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm pt-2">
                    <div>
                      <span className="text-slate-400 block text-xs">Tuition + Exam + Other</span>
                      <span className="text-slate-200 font-bold">INR {bal.calculation?.subtotal}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-xs">Accrued Fines</span>
                      <span className="text-red-400 font-bold">INR {bal.calculation?.accruedFine}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-xs">Total Amount Paid</span>
                      <span className="text-green-400 font-bold">INR {bal.calculation?.amountPaid}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-xs">Net Outstanding</span>
                      <span className="text-slate-100 font-extrabold text-base">INR {bal.calculation?.netOutstanding}</span>
                    </div>
                  </div>

                  {bal.calculation?.netOutstanding > 0 && (
                    <div className="border-t border-slate-850 pt-4 flex justify-end">
                      <Button variant="primary" onClick={() => handleSimulatePayment(bal.feeStructure?._id, bal.calculation?.netOutstanding)}>
                        Pay Outstanding (INR {bal.calculation?.netOutstanding})
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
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
