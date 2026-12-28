import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { MapPin, Shield, User, Loader2, Users, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import EnterpriseFooter from '../components/Layout/EnterpriseFooter';

const INDIA_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", 
  "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", 
  "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", 
  "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", 
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", 
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"
];

export default function LoginPage() {
  const { loginWithCredentials, registerUser, registerAdmin, loginDemo } = useAuth();
  
  // view = 'init' | 'citizen' | 'admin'
  const [view, setView] = useState('init');
  // mode = 'login' | 'register'
  const [mode, setMode] = useState('login');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // Shared Forms
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Registration Only
  const [name, setName] = useState(''); // citizen
  const [stateField, setStateField] = useState(''); // admin or citizen fallback
  const [districtField, setDistrictField] = useState(''); // admin or citizen fallback
  const [manualCitizenLocation, setManualCitizenLocation] = useState(false);

  const handleBack = () => {
    setView('init');
    setMode('login');
    setError(null);
    setSuccessMsg(null);
    setEmail('');
    setPassword('');
    setShowPassword(false);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    // Request notification permissions explicitly on a user gesture
    if ("Notification" in window && Notification.permission !== "granted") {
      try { await Notification.requestPermission(); } catch { void 0; }
    }

    try {
      if (view === 'citizen' && mode === 'register') {
        if (!name || !email || !password) throw new Error("Please fill out all fields.");

        // Allow manual State & District if chosen or after GPS fallback
        if (manualCitizenLocation) {
          if (!stateField || !districtField) throw new Error("Please select your State and enter your District.");
          const res = registerUser(name, email, password, stateField, districtField.trim());
          if (!res.success) throw new Error(res.error);
          setSuccessMsg(res.message);
          setMode('login');
          setPassword('');
          setLoading(false);
          return;
        }
        
        // Helper: complete registration with lat/lng via reverse geocoding
        const completeRegistrationWithCoords = async (lat, lng) => {
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
            const data = await res.json();
            if (data && data.address) {
              const state = data.address.state;
              const district = data.address.state_district || data.address.county || data.address.city;
              if (state && district) {
                const res = registerUser(name, email, password, state, district);
                if (!res.success) setError(res.error);
                else {
                  setSuccessMsg(res.message);
                  setMode('login');
                  setPassword('');
                }
              } else {
                setError("Could not determine detailed location.");
              }
            } else setError("Failed to reverse geocode.");
          } catch { setError("Geocoding API error."); }
          finally { setLoading(false); }
        };

        // Use laptop GPS (browser geolocation API) to detect citizen location
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              // GPS success — use actual device coordinates
              console.log(`📍 GPS location acquired: ${pos.coords.latitude}, ${pos.coords.longitude} (accuracy: ${pos.coords.accuracy}m)`);
              await completeRegistrationWithCoords(pos.coords.latitude, pos.coords.longitude);
            },
            (geoErr) => {
              // GPS failed — show specific guidance based on the error
              console.error("GPS error:", geoErr.code, geoErr.message);
              let msg = "";
              switch (geoErr.code) {
                case 1: // PERMISSION_DENIED
                  msg = "📍 Location permission denied. Please allow location access:\n\n" +
                        "1. Open System Settings → Privacy & Security → Location Services\n" +
                        "2. Enable Location Services (toggle ON)\n" +
                        "3. Scroll down and enable your browser (Chrome/Safari/Firefox)\n" +
                        "4. Refresh this page and try again";
                  break;
                case 2: // POSITION_UNAVAILABLE
                  msg = "📍 GPS position unavailable. Make sure Location Services is enabled in System Settings → Privacy & Security → Location Services, and your browser is allowed.";
                  break;
                case 3: // TIMEOUT
                  msg = "📍 GPS location timed out. Please ensure Location Services is ON in System Settings → Privacy & Security → Location Services, allow your browser, then try again.";
                  break;
                default:
                  msg = "📍 Could not get GPS location. Please enable Location Services in System Settings → Privacy & Security → Location Services.";
              }
              setError(msg + " Or select your State & District manually below.");
              setManualCitizenLocation(true);
              setLoading(false);
            },
            { timeout: 15000, enableHighAccuracy: true, maximumAge: 60000 }
          );
        } else {
          setError("Your browser does not support GPS location. Please select your State & District manually below.");
          setManualCitizenLocation(true);
          setLoading(false);
        }
        return; // wait for geo callback
      } 
      
      else if (view === 'admin' && mode === 'register') {
        if (!email || !password || !stateField || !districtField) throw new Error("Please fill out all fields.");
        const res = registerAdmin(email, password, stateField, districtField);
        if (!res.success) throw new Error(res.error);
        else {
          setSuccessMsg(res.message);
          setMode('login');
          setPassword('');
        }
      } 
      
      else if (mode === 'login') {
        if (!email || !password) throw new Error("Please enter email and password.");
        const res = await loginWithCredentials(email, password, view);
        if (!res.success) throw new Error(res.error);
      }
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  if (view === 'init') {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col justify-between p-4 sm:p-6">
        <div className="flex-1 flex items-center justify-center py-6">
          <div className="w-full max-w-4xl px-2 sm:px-4">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold font-mono text-white mb-4">
              AIoT <span className="text-primary-500">RoadMonitor</span>
            </h1>
            <p className="text-gray-400 text-lg">Select your portal to continue</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            {/* Citizen Box */}
            <button 
              onClick={() => { setView('citizen'); setMode('login'); }}
              className="glass-card hover:-translate-y-2 hover:shadow-[0_0_30px_rgba(255,107,0,0.2)] transition-all duration-300 p-8 rounded-3xl text-center group border border-white/5 bg-dark-900/50"
            >
              <div className="w-20 h-20 bg-primary-500/10 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-primary-500/20 transition-colors">
                <Users className="w-10 h-10 text-primary-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-3">Citizen Portal</h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                Access local road hazard maps, receive live driving alerts, and track pothole repairs in your district.
              </p>
            </button>

            {/* Admin Box */}
            <button 
              onClick={() => { setView('admin'); setMode('login'); }}
              className="glass-card hover:-translate-y-2 hover:shadow-[0_0_30px_rgba(59,130,246,0.2)] transition-all duration-300 p-8 rounded-3xl text-center group border border-white/5 bg-dark-900/50"
            >
              <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-blue-500/20 transition-colors">
                <Shield className="w-10 h-10 text-blue-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-3">Official Admin</h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                Monitor real-time AI and NodeMCU hardware sensor data, manage repair lifecycles, and view global analytics.
              </p>
            </button>
          </div>

          {/* One-Click Live Demo Access */}
          <div className="mt-8 max-w-2xl mx-auto p-5 rounded-2xl border border-teal-500/20 bg-teal-500/5 text-center">
            <p className="text-xs font-mono uppercase tracking-widest text-teal-400 mb-3">Instant Evaluation Access</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => loginDemo('admin')}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-teal-500 text-slate-950 font-semibold text-sm hover:bg-teal-400 transition-colors"
              >
                Launch Official Admin Demo
              </button>
              <button
                onClick={() => loginDemo('citizen')}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white/10 text-white font-semibold text-sm border border-white/10 hover:bg-white/15 transition-colors"
              >
                Launch Citizen Safety Demo
              </button>
              <a
                href="/demo"
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-gray-300 hover:text-white text-sm font-medium transition-colors"
              >
                Survey Workbench →
              </a>
              <a
                href="/research"
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-gray-300 hover:text-white text-sm font-medium transition-colors"
              >
                Evidence &amp; Limitations
              </a>
              <a
                href="/overview"
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-gray-400 hover:text-white text-sm font-medium transition-colors"
              >
                Platform Overview
              </a>
            </div>
          </div>
        </div>
        </div>
        <EnterpriseFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-950 flex flex-col justify-between p-4 sm:p-6">
      <div className="flex-1 flex items-center justify-center py-6">
      <div className="glass-card w-full max-w-md p-8 animate-fade-in relative overflow-hidden">
        {/* Decorative Glow */}
        <div className={`absolute -top-20 -right-20 w-40 h-40 rounded-full blur-3xl ${view === 'admin' ? 'bg-blue-500/20' : 'bg-primary-500/20'}`} />
        
        <button onClick={handleBack} className="absolute top-6 left-6 text-gray-400 hover:text-white flex items-center gap-1 text-xs font-semibold uppercase tracking-wider">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="text-center mb-8 mt-6">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 ${view === 'admin' ? 'bg-blue-500/20 text-blue-400' : 'bg-primary-500/20 text-primary-400'}`}>
            {view === 'admin' ? <Shield className="w-6 h-6" /> : <Users className="w-6 h-6" />}
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            {view === 'admin' ? 'Admin Portal' : 'Citizen Portal'}
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            {mode === 'login' ? 'Sign in to your account' : 'Create a new account'}
          </p>
        </div>

        {/* Toggle Login/Register */}
        <div className="flex bg-dark-900 rounded-lg p-1 mb-6">
          <button
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === 'login' ? `bg-white/10 text-white shadow-lg border border-white/5` : 'text-gray-400 hover:text-white'}`}
            onClick={() => { setMode('login'); setError(null); setSuccessMsg(null); }}
          >
            Sign In
          </button>
          <button
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === 'register' ? `bg-white/10 text-white shadow-lg border border-white/5` : 'text-gray-400 hover:text-white'}`}
            onClick={() => { setMode('register'); setError(null); setSuccessMsg(null); }}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}
        
        {successMsg && (
          <div className="mb-6 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          
          {/* Name Field (Citizen Register) */}
          {mode === 'register' && view === 'citizen' && (
            <div>
               <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Full Name</label>
               <input type="text" value={name} onChange={e => setName(e.target.value)}
                 className="w-full bg-dark-900 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500" required />
            </div>
          )}

          {/* District & State Fields (Admin Register or Citizen Manual Location) */}
          {mode === 'register' && (view === 'admin' || (view === 'citizen' && manualCitizenLocation)) && (
             <>
               <div className="grid grid-cols-2 gap-2">
                 <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">State</label>
                    <select value={stateField} onChange={e => setStateField(e.target.value)}
                      className="w-full bg-dark-900 border border-white/10 rounded-xl px-3 py-3 text-white focus:outline-none focus:border-blue-500" required>
                      <option value="" disabled>Select State</option>
                      {INDIA_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                 </div>
                 <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">District</label>
                    <input type="text" placeholder="Tirunelveli" value={districtField} onChange={e => setDistrictField(e.target.value)}
                      className="w-full bg-dark-900 border border-white/10 rounded-xl px-3 py-3 text-white focus:outline-none focus:border-blue-500 placeholder:text-gray-600" required />
                 </div>
               </div>
             </>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email / Username</label>
            <input type="text" placeholder="Enter email" value={email} onChange={e => setEmail(e.target.value)}
              className={`w-full bg-dark-900 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none ${view === 'admin' ? 'focus:border-blue-500' : 'focus:border-primary-500'} placeholder:text-gray-600`} required />
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Password</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="••••••••" 
                value={password} 
                onChange={e => setPassword(e.target.value)}
                className={`w-full bg-dark-900 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none ${view === 'admin' ? 'focus:border-blue-500' : 'focus:border-primary-500'} placeholder:text-gray-600`} 
                required 
              />
              <button
                type="button"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex="-1"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>
          
          {mode === 'register' && view === 'citizen' && (
             <div className="p-3 mt-4 bg-white/5 rounded-xl border border-white/10 font-medium flex items-start justify-between gap-3 text-xs text-gray-400">
               <div className="flex items-start gap-2.5">
                 <MapPin className="w-5 h-5 flex-shrink-0 text-primary-400" />
                 <p>
                   {manualCitizenLocation
                     ? 'Enter your State & District above to receive local hazard alerts.'
                     : 'Your State & District will be auto-located via GPS during registration.'}
                 </p>
               </div>
               <button
                 type="button"
                 onClick={() => setManualCitizenLocation(!manualCitizenLocation)}
                 className="text-primary-400 hover:text-primary-300 whitespace-nowrap underline"
               >
                 {manualCitizenLocation ? 'Use GPS' : 'Enter manually'}
               </button>
             </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 mt-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-75 relative overflow-hidden group text-white 
              ${view === 'admin' ? 'bg-blue-600 hover:bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.3)]' : 'bg-primary-600 hover:bg-primary-500 shadow-[0_0_20px_rgba(255,107,0,0.3)]'}
            `}
          >
            {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</> : (mode === 'login' ? 'Sign In' : 'Create Account')}
          </button>

        </form>
      </div>
      </div>
      <EnterpriseFooter />
    </div>
  );
}
