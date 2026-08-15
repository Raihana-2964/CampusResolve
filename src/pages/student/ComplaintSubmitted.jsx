import { useLocation, useNavigate } from "react-router-dom";

export default function ComplaintSubmitted() {
  const location = useLocation();
  const navigate = useNavigate();
  const complaintCode = location.state?.complaintCode;

  return (
    <div className="max-w-xl mx-auto text-center py-16">
      <h1 className="text-2xl font-bold text-[#0f1f3d] mb-4">
        Complaint Submitted
      </h1>
      <p className="text-gray-600 mb-2">
        Your complaint has been received and assigned for review.
      </p>
      {complaintCode && (
        <p className="text-lg font-mono bg-gray-100 inline-block px-4 py-2 rounded-lg mt-2 mb-6">
          {complaintCode}
        </p>
      )}
      <div className="mt-6">
        <button
          onClick={() => navigate("/student/dashboard")}
          className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
