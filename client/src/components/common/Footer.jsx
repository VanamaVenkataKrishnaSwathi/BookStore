import { Link } from 'react-router-dom';
import { BookOpen, Mail, Phone, MapPin, Globe, MessageCircle, Camera, Play } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-stone-900 text-stone-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 bg-gradient-to-br from-amber-700 to-amber-500 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                Book<span className="text-amber-400">Store</span>
              </span>
            </Link>
            <p className="text-sm text-stone-400 leading-relaxed mb-4">
              Your favorite destination for books of all genres. Discover, read, and grow with our curated collection.
            </p>
            <div className="flex gap-3">
              {[
                { label: 'Facebook', Icon: Globe },
                { label: 'Twitter', Icon: MessageCircle },
                { label: 'Instagram', Icon: Camera },
                { label: 'YouTube', Icon: Play },
              ].map(({ label, Icon }) => (
                <a key={label} href="#" aria-label={label} className="w-8 h-8 bg-stone-800 hover:bg-amber-600 rounded-full flex items-center justify-center transition-colors">
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              {[
                { label: 'Browse Books', to: '/books' },
                { label: 'Featured Books', to: '/books?featured=true' },
                { label: 'New Arrivals', to: '/books?sort=newest' },
                { label: 'Best Sellers', to: '/books?sort=rating' },
                { label: 'My Orders', to: '/orders' },
              ].map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="hover:text-amber-400 transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h4 className="text-white font-semibold mb-4">Categories</h4>
            <ul className="space-y-2 text-sm">
              {[
                { label: 'Fiction', slug: 'fiction' },
                { label: 'Non-Fiction', slug: 'non-fiction' },
                { label: 'Science & Technology', slug: 'science-technology' },
                { label: 'Romance', slug: 'romance' },
                { label: "Children's Books", slug: 'childrens-books' },
                { label: 'Self-Help', slug: 'self-help' },
              ].map((cat) => (
                <li key={cat.slug}>
                  <Link to={`/books?category=${cat.slug}`} className="hover:text-amber-400 transition-colors">
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-semibold mb-4">Contact Us</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 text-amber-400 shrink-0" />
                <span>123 Book Street, Library District, Mumbai - 400001</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                <span>support@bookstore.com</span>
              </li>
            </ul>
            <div className="mt-4 p-3 bg-stone-800 rounded-lg">
              <p className="text-xs text-stone-400 mb-2">Subscribe for updates</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="your@email.com"
                  className="flex-1 bg-stone-700 text-white text-xs px-3 py-1.5 rounded-md focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
                <button className="bg-amber-600 hover:bg-amber-500 text-white text-xs px-3 py-1.5 rounded-md transition-colors">
                  Go
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <p>© {new Date().getFullYear()} BookStore. All rights reserved.</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-amber-400 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-amber-400 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-amber-400 transition-colors">Refund Policy</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
