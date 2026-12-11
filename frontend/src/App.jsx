import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, CreditCard, CalendarDays, Plus, Search,
  Bell, Settings, X, Pencil, Trash2, ArrowUpRight,
  Wallet, TrendingUp, Clock3, CheckCircle2, LoaderCircle,
  Sparkles, ChevronDown, CircleDollarSign
} from "lucide-react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const categories = ["Productivity", "Entertainment", "Development", "Design", "Education", "Other"];

const initialForm = {
  name: "",
  category: "Productivity",
  price: "",
  billing_cycle: "Monthly",
  renewal_date: "",
  payment_method: "UPI",
  notes: ""
};

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  }).format(value || 0);
}

function monthlyCost(item) {
  return item.billing_cycle === "Yearly" ? item.price / 12 : item.price;
}

function daysUntil(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(`${dateString}T00:00:00`);
  return Math.ceil((date - today) / 86400000);
}

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric"
  });
}

function App() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  async function loadSubscriptions() {
    try {
      const response = await fetch(`${API}/subscriptions`);
      if (!response.ok) throw new Error("Could not load subscriptions.");
      const data = await response.json();
      setError("");
      setSubscriptions(data);
    } catch {
      setError("Can't connect to the backend. Make sure FastAPI is running on port 8000.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    fetch(`${API}/subscriptions`)
      .then(response => {
        if (!response.ok) {
          throw new Error("Could not load subscriptions.");
        }
        return response.json();
      })
      .then(data => {
        if (!cancelled) {
          setError("");
          setSubscriptions(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Can't connect to the backend. Make sure FastAPI is running on port 8000.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const monthlyTotal = subscriptions.reduce((sum, item) => sum + monthlyCost(item), 0);
  const yearlyTotal = monthlyTotal * 12;
  const upcoming = subscriptions
    .filter(item => daysUntil(item.renewal_date) >= 0)
    .sort((a, b) => a.renewal_date.localeCompare(b.renewal_date));
  const dueSoon = upcoming.filter(item => daysUntil(item.renewal_date) <= 7);

  const visibleSubscriptions = useMemo(() => {
    return subscriptions.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === "All" || item.category === filter;
      return matchesSearch && matchesFilter;
    });
  }, [subscriptions, search, filter]);

  function openAdd() {
    setEditing(null);
    setForm(initialForm);
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      price: String(item.price),
      billing_cycle: item.billing_cycle,
      renewal_date: item.renewal_date,
      payment_method: item.payment_method || "UPI",
      notes: item.notes || ""
    });
    setModalOpen(true);
  }

  async function saveSubscription(event) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const payload = {
        ...form,
        price: Number(form.price)
      };
      const response = await fetch(
        editing ? `${API}/subscriptions/${editing.id}` : `${API}/subscriptions`,
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail?.[0]?.msg || result.detail || "Unable to save subscription.");
      }
      setModalOpen(false);
      setNotice(editing ? "Subscription updated successfully." : "Subscription added successfully.");
      await loadSubscriptions();
    } catch (err) {
      setNotice(typeof err.message === "string" ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSubscription(item) {
    if (!window.confirm(`Delete ${item.name}? This cannot be undone.`)) return;
    try {
      const response = await fetch(`${API}/subscriptions/${item.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setNotice(`${item.name} was deleted.`);
      await loadSubscriptions();
    } catch {
      setNotice("Could not delete this subscription. Please try again.");
    }
  }

  const categoryColors = {
    Productivity: "purple",
    Entertainment: "pink",
    Development: "blue",
    Design: "orange",
    Education: "green",
    Other: "gray"
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Sparkles size={21} /></div>
          <span>sub<span>zen</span></span>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          <a className="nav-item active" href="#overview"><LayoutDashboard size={18}/> Overview</a>
          <a className="nav-item" href="#subscriptions"><CreditCard size={18}/> Subscriptions</a>
          <a className="nav-item" href="#renewals"><CalendarDays size={18}/> Renewals</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon"><Sparkles size={17}/></div>
            <strong>Stay in control</strong>
            <p>Keep every recurring expense in one place.</p>
          </div>
          <a className="nav-item" href="#settings"><Settings size={18}/> Settings</a>
          <div className="profile">
            <div className="avatar">S</div>
            <div><strong>SubZen User</strong><small>Personal workspace</small></div>
            <ChevronDown size={16}/>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> Overview</div>
          <div className="top-actions">
            <span className="today-label">{new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</span>
            <button className="icon-button" title="Notifications"><Bell size={18}/>{dueSoon.length > 0 && <i/>}</button>
            <div className="top-avatar">S</div>
          </div>
        </header>

        <section className="page-heading" id="overview">
          <div>
            <div className="eyebrow"><span className="eyebrow-dot"/> YOUR FINANCIAL OVERVIEW</div>
            <h1>Good to see you<span className="wave"> ✨</span></h1>
            <p className="subtitle">A little clarity goes a long way. Here's your subscription snapshot.</p>
          </div>
          <button className="primary-button" onClick={openAdd}><Plus size={18}/> Add subscription</button>
        </section>

        {notice && (
          <div className="notice" role="status">
            <CheckCircle2 size={17}/>{notice}
            <button onClick={() => setNotice("")}><X size={16}/></button>
          </div>
        )}
        {error && <div className="error-banner">{error} <button onClick={loadSubscriptions}>Retry</button></div>}

        <section className="stats-grid">
          <div className="stat-card featured">
            <div className="stat-top"><span>Monthly spending</span><div className="stat-icon"><Wallet size={19}/></div></div>
            <div className="stat-value">{money(monthlyTotal)}</div>
            <div className="stat-foot"><span className="trend"><TrendingUp size={14}/> Monthly equivalent</span><span>INR</span></div>
          </div>
          <div className="stat-card">
            <div className="stat-top"><span>Active subscriptions</span><div className="stat-icon lavender"><CreditCard size={19}/></div></div>
            <div className="stat-value">{subscriptions.length}</div>
            <div className="stat-foot"><span className="muted">Across all categories</span><span className="mini-dot"/></div>
          </div>
          <div className="stat-card">
            <div className="stat-top"><span>Yearly projection</span><div className="stat-icon peach"><CircleDollarSign size={19}/></div></div>
            <div className="stat-value">{money(yearlyTotal)}</div>
            <div className="stat-foot"><span className="muted">Based on current plans</span><span className="mini-dot peach-dot"/></div>
          </div>
          <div className="stat-card">
            <div className="stat-top"><span>Upcoming renewals</span><div className="stat-icon mint"><Clock3 size={19}/></div></div>
            <div className="stat-value">{upcoming.length}</div>
            <div className="stat-foot"><span className="muted">{dueSoon.length} due in 7 days</span><span className="mini-dot mint-dot"/></div>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel subscriptions-panel" id="subscriptions">
            <div className="panel-heading">
              <div><h2>Your subscriptions</h2><p>Manage all your recurring plans.</p></div>
              <button className="text-button" onClick={openAdd}><Plus size={16}/> Add new</button>
            </div>

            <div className="toolbar">
              <div className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search subscriptions..."/></div>
              <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter by category">
                <option value="All">All categories</option>
                {categories.map(category => <option key={category}>{category}</option>)}
              </select>
            </div>

            {loading ? (
              <div className="loading-state"><LoaderCircle className="spin" size={25}/> Loading your subscriptions...</div>
            ) : visibleSubscriptions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><CreditCard size={25}/></div>
                <h3>{subscriptions.length === 0 ? "Your space is ready" : "No matches found"}</h3>
                <p>{subscriptions.length === 0 ? "Add your first subscription and start tracking your recurring expenses." : "Try another search or category filter."}</p>
                {subscriptions.length === 0 && <button className="primary-button" onClick={openAdd}><Plus size={17}/> Add your first subscription</button>}
              </div>
            ) : (
              <div className="subscription-list">
                {visibleSubscriptions.map(item => {
                  const days = daysUntil(item.renewal_date);
                  return (
                    <article className="subscription-row" key={item.id}>
                      <div className={`service-icon ${categoryColors[item.category] || "gray"}`}>
                        {item.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="service-info">
                        <strong>{item.name}</strong>
                        <div className="service-meta"><span className={`category-tag ${categoryColors[item.category] || "gray"}`}>{item.category}</span><span>{item.billing_cycle}</span></div>
                      </div>
                      <div className="service-price"><strong>{money(item.price)}</strong><small>per {item.billing_cycle === "Yearly" ? "year" : "month"}</small></div>
                      <div className="renewal-info"><small>Renews</small><strong>{formatDate(item.renewal_date)}</strong><span className={days >= 0 && days <= 7 ? "due-soon" : "renewal-muted"}>{days < 0 ? "Past date" : days === 0 ? "Today" : `${days} days left`}</span></div>
                      <div className="row-actions">
                        <button title="Edit subscription" onClick={() => openEdit(item)}><Pencil size={16}/></button>
                        <button title="Delete subscription" onClick={() => deleteSubscription(item)}><Trash2 size={16}/></button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            <div className="panel-footer"><span>Showing {visibleSubscriptions.length} of {subscriptions.length} subscriptions</span><span>Synced with your database <CheckCircle2 size={14}/></span></div>
          </div>

          <div className="right-column">
            <div className="panel renewal-panel" id="renewals">
              <div className="panel-heading"><div><h2>Coming up</h2><p>Your next renewal dates.</p></div><CalendarDays size={19} className="heading-icon"/></div>
              {upcoming.length === 0 ? (
                <div className="small-empty">No upcoming renewals yet.</div>
              ) : (
                <div className="renewal-list">
                  {upcoming.slice(0, 4).map(item => {
                    const days = daysUntil(item.renewal_date);
                    return <div className="renewal-item" key={item.id}>
                      <div className="date-tile"><strong>{new Date(`${item.renewal_date}T00:00:00`).getDate()}</strong><small>{new Date(`${item.renewal_date}T00:00:00`).toLocaleDateString("en-IN", {month:"short"})}</small></div>
                      <div className="renewal-name"><strong>{item.name}</strong><small>{days === 0 ? "Renews today" : `In ${days} day${days === 1 ? "" : "s"}`}</small></div>
                      <strong className="renewal-amount">{money(item.price)}</strong>
                    </div>;
                  })}
                </div>
              )}
              <a href="#subscriptions" className="view-link">View all subscriptions <ArrowUpRight size={15}/></a>
            </div>

            <div className="tip-card">
              <div className="tip-spark"><Sparkles size={18}/></div>
              <span className="tip-label">A LITTLE REMINDER</span>
              <h3>Small expenses add up.</h3>
              <p>Review your subscriptions regularly and keep the ones that bring value to your day.</p>
              <div className="tip-decoration">✳</div>
            </div>
          </div>
        </section>

        <footer className="app-footer"><span>Made for a calmer financial life.</span><span>SUBZEN <b>•</b> SUBSCRIPTION TRACKER</span></footer>
      </main>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false); }}>
          <div className="modal">
            <div className="modal-header">
              <div><span className="eyebrow">SUBSCRIPTION DETAILS</span><h2>{editing ? "Edit subscription" : "Add a subscription"}</h2><p>Keep your recurring expenses organised.</p></div>
              <button className="close-button" onClick={() => setModalOpen(false)}><X size={19}/></button>
            </div>
            <form onSubmit={saveSubscription}>
              <label>Subscription name<input required maxLength="100" placeholder="e.g. CloudNote" value={form.name} onChange={e => setForm({...form, name:e.target.value})}/></label>
              <div className="form-two">
                <label>Category<select value={form.category} onChange={e => setForm({...form, category:e.target.value})}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
                <label>Price (₹)<input required type="number" min="0.01" step="0.01" placeholder="299" value={form.price} onChange={e => setForm({...form, price:e.target.value})}/></label>
              </div>
              <div className="form-two">
                <label>Billing cycle<select value={form.billing_cycle} onChange={e => setForm({...form, billing_cycle:e.target.value})}><option>Monthly</option><option>Yearly</option></select></label>
                <label>Renewal date<input required type="date" value={form.renewal_date} onChange={e => setForm({...form, renewal_date:e.target.value})}/></label>
              </div>
              <label>Payment method<input maxLength="50" placeholder="UPI, Card, etc." value={form.payment_method} onChange={e => setForm({...form, payment_method:e.target.value})}/></label>
              <label>Notes <span className="optional">(optional)</span><textarea rows="2" placeholder="Add a note..." value={form.notes} onChange={e => setForm({...form, notes:e.target.value})}/></label>
              <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? <LoaderCircle className="spin" size={17}/> : <Plus size={17}/>} {saving ? "Saving..." : editing ? "Save changes" : "Add subscription"}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
