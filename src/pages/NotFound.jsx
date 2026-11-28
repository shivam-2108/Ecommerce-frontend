import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
      <p className="text-sm font-bold uppercase tracking-widest text-indigo-600">
        404
      </p>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
        Page Not Found
      </h1>
      <p className="text-sm text-slate-500 max-w-md">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Return Home
      </Link>
    </div>
  );
}
