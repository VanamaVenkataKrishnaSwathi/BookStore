import { Link } from 'react-router-dom';
import { BookOpen, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center animate-fade-in">
      <div className="text-8xl mb-6">📚</div>
      <h1 className="text-7xl font-bold text-amber-600 mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
        404
      </h1>
      <h2 className="text-2xl font-bold text-stone-800 mb-3">Page Not Found</h2>
      <p className="text-stone-500 max-w-md mb-8 leading-relaxed">
        Looks like this page went missing, like a book that was never returned to the library.
        Let's get you back to the shelves.
      </p>
      <div className="flex flex-col sm:flex-row gap-4">
        <Link
          to="/"
          className="flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold px-8 py-3 rounded-full transition-all shadow-md hover:shadow-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        <Link
          to="/books"
          className="flex items-center justify-center gap-2 border-2 border-amber-200 hover:border-amber-400 text-amber-800 font-semibold px-8 py-3 rounded-full transition-all hover:bg-amber-50"
        >
          <BookOpen className="w-4 h-4" />
          Browse Books
        </Link>
      </div>
    </div>
  );
}
