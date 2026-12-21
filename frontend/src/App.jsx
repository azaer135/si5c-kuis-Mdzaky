import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

const jenisConfig = {
  akademik: { label: 'Akademik', icon: '🎓', className: 'akademik' },
  olahraga: { label: 'Olahraga', icon: '🏀', className: 'olahraga' },
  seni: { label: 'Seni', icon: '🎨', className: 'seni' },
  sosial: { label: 'Sosial', icon: '🤝', className: 'sosial' },
};

const API_KEY = 'alamak_12';

async function readApiResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Respons server bukan JSON (HTTP ${response.status}). Pastikan backend berjalan.`);
  }
  return response.json();
}

function Icon({ name, size = 20 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4  0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    refresh: <><path d="M20 11a8.1 8.1 0 0 0-15.5-2M4 4v5h5"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2M20 20v-5h-5"/></>,
    close: <><path d="M18 6 6 18M6 6l12 12"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function App() {
  const navigate = useNavigate();
  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('studentUser') || 'null');
    } catch {
      return null;
    }
  });
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('semua');
  const [selected, setSelected] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [newOrganization, setNewOrganization] = useState({
    nama: '', jenis: 'akademik', ketua: '', tahunBerdiri: '', jumlahAnggota: '0',
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [joinedIds, setJoinedIds] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('joinedUkms') || '[]').map(Number));
    } catch {
      return new Set();
    }
  });

  async function loadOrganizations() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/student-organizations');
      if (!response.ok) throw new Error(`Gagal memuat data (HTTP ${response.status})`);
      setOrganizations(await readApiResponse(response));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void Promise.resolve().then(loadOrganizations); }, []);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return organizations.filter((item) => {
      const matchesFilter = filter === 'semua' || item.jenis === filter;
      const matchesSearch = !keyword || [item.nama, item.ketua, item.jenis].some((value) =>
        String(value).toLowerCase().includes(keyword)
      );
      return matchesFilter && matchesSearch;
    });
  }, [organizations, search, filter]);

  const totalMembers = organizations.reduce((sum, item) => sum + (item.jumlahAnggota || 0), 0);
  const userInitials = (currentUser?.nama || 'Siswa').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();

  function logout() {
    localStorage.removeItem('studentUser');
    navigate('/login', { replace: true });
  }

  async function toggleMembership(item) {
    const joined = joinedIds.has(item.id);
    setActionLoading(true);
    setToast(null);
    try {
      const response = await fetch(`/api/student-organizations/${item.id}/${joined ? 'leave' : 'join'}`, {
        method: 'POST',
        headers: {
          'x-api-key': 'alamak_12',
        },
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Gagal mengubah keanggotaan');

      const updated = result.data;
      setOrganizations((current) => current.map((organization) =>
        organization.id === updated.id ? updated : organization
      ));
      setSelected((current) => current?.id === updated.id ? updated : current);

      setJoinedIds((current) => {
        const next = new Set(current);
        if (joined) next.delete(item.id);
        else next.add(item.id);
        localStorage.setItem('joinedUkms', JSON.stringify([...next]));
        return next;
      });
      setToast(joined ? `Anda keluar dari ${item.nama}` : `Anda bergabung dengan ${item.nama}`);
      window.setTimeout(() => setToast(null), 2600);
    } catch (err) {
      setToast(err.message);
      window.setTimeout(() => setToast(null), 2600);
    } finally {
      setActionLoading(false);
    }
  }

  async function createOrganization(event) {
    event.preventDefault();
    setFormLoading(true);
    setFormError('');
    try {
      const payload = {
        nama: newOrganization.nama.trim(),
        jenis: newOrganization.jenis,
        ketua: newOrganization.ketua.trim(),
        jumlahAnggota: Number(newOrganization.jumlahAnggota),
      };
      if (newOrganization.tahunBerdiri) payload.tahunBerdiri = Number(newOrganization.tahunBerdiri);

      const response = await fetch('/api/student-organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY },
        body: JSON.stringify(payload),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Gagal menambahkan kegiatan');

      setOrganizations((current) => [...current, result.data]);
      setShowCreateForm(false);
      setNewOrganization({ nama: '', jenis: 'akademik', ketua: '', tahunBerdiri: '', jumlahAnggota: '0' });
      setToast('Kegiatan berhasil ditambahkan');
      window.setTimeout(() => setToast(null), 2600);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  }

  async function deleteOrganization(item) {
    if (!window.confirm(`Hapus ${item.nama}? Kegiatan ini tidak akan tampil lagi.`)) return;
    setActionLoading(true);
    setToast(null);
    try {
      const response = await fetch(`/api/student-organizations/${item.id}`, {
        method: 'DELETE',
        headers: { 'x-api-key': API_KEY },
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Gagal menghapus kegiatan');

      setOrganizations((current) => current.filter((organization) => organization.id !== item.id));
      setSelected((current) => current?.id === item.id ? null : current);
      setJoinedIds((current) => {
        const next = new Set(current);
        next.delete(item.id);
        localStorage.setItem('joinedUkms', JSON.stringify([...next]));
        return next;
      });
      setToast(`${item.nama} berhasil dihapus`);
      window.setTimeout(() => setToast(null), 2600);
    } catch (err) {
      setToast(err.message);
      window.setTimeout(() => setToast(null), 2600);
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><span>UK</span></div>
          <div><strong>UKM Campus</strong><small>Portal organisasi</small></div>
        </div>
        <nav>
          <button className="nav-item active"><Icon name="grid" /><span>Organisasi</span></button>
          <button className="nav-item" onClick={() => document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' })}><Icon name="users" /><span>Anggota</span></button>
        </nav>
        <div className="profile">
          <div className="avatar">{userInitials}</div>
          <div className="profile-info"><strong>{currentUser?.nama || 'Pengguna'}</strong><small>{currentUser?.kelas ? `Kelas ${currentUser.kelas}` : 'Mahasiswa'}</small></div>
          <button className="logout-button" onClick={logout}>Keluar</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">DASHBOARD UKM</p>
            <h1>Organisasi Mahasiswa</h1>
          </div>
          <div className="topbar-actions">
            <button className="refresh-button" onClick={loadOrganizations} disabled={loading}>
              <Icon name="refresh" size={18} /> <span>Refresh</span>
            </button>
            <button className="add-button" onClick={() => { setFormError(''); setShowCreateForm(true); }}>
              <span aria-hidden="true">＋</span> Tambah kegiatan
            </button>
          </div>
        </header>

        <section className="stats-grid">
          <article className="stat-card"><div className="stat-icon purple"><Icon name="grid" /></div><div><span>Total Organisasi</span><strong>{organizations.length}</strong></div></article>
          <article className="stat-card"><div className="stat-icon green"><Icon name="users" /></div><div><span>Total Anggota</span><strong>{totalMembers}</strong></div></article>
          <article className="stat-card"><div className="stat-icon orange">🏆</div><div><span>Jenis Kegiatan</span><strong>{new Set(organizations.map((item) => item.jenis)).size}</strong></div></article>
        </section>

        <section className="directory" id="directory">
          <div className="directory-header">
            <div><h2>Daftar Organisasi</h2><p>{filtered.length} organisasi ditampilkan</p></div>
            <div className="search-box"><Icon name="search" size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari organisasi atau ketua..." /></div>
          </div>

          <div className="filters" role="group" aria-label="Filter jenis organisasi">
            {['semua', 'akademik', 'olahraga', 'seni', 'sosial'].map((jenis) => (
              <button key={jenis} className={filter === jenis ? 'active' : ''} onClick={() => setFilter(jenis)}>
                {jenis === 'semua' ? 'Semua' : `${jenisConfig[jenis].icon} ${jenisConfig[jenis].label}`}
              </button>
            ))}
          </div>

          {loading && <div className="state-box"><span className="spinner"/><p>Memuat data organisasi...</p></div>}
          {!loading && error && <div className="state-box error"><strong>Terjadi kesalahan</strong><p>{error}</p><button onClick={loadOrganizations}>Coba lagi</button></div>}
          {!loading && !error && (
            <div className="card-grid">
              {filtered.map((item) => {
                const config = jenisConfig[item.jenis] || jenisConfig.akademik;
                return (
                  <article className="organization-card" key={item.id} onClick={() => setSelected(item)}>
                    <div className="card-top">
                      <div className={`category-icon ${config.className}`}>{config.icon}</div>
                      <span className={`badge ${config.className}`}>{config.label}</span>
                    </div>
                    <h3>{item.nama}</h3>
                    <div className="card-meta">
                      <div><span>Ketua</span><strong>{item.ketua}</strong></div>
                      <div><span>Anggota</span><strong>{item.jumlahAnggota} orang</strong></div>
                    </div>
                    <div className="card-actions">
                      <button
                        className={`membership-button ${joinedIds.has(item.id) ? 'joined' : ''}`}
                        disabled={actionLoading}
                        onClick={(event) => { event.stopPropagation(); toggleMembership(item); }}
                      >
                        {joinedIds.has(item.id) ? 'Keluar' : 'Bergabung'}
                      </button>
                      <button className="detail-button" onClick={(event) => { event.stopPropagation(); setSelected(item); }}>Lihat detail <span>→</span></button>
                      <button className="delete-button" aria-label={`Hapus ${item.nama}`} title="Hapus kegiatan" disabled={actionLoading} onClick={(event) => { event.stopPropagation(); deleteOrganization(item); }}>Hapus</button>
                    </div>
                  </article>
                );
              })}
              {filtered.length === 0 && <div className="empty-state"><span>⌕</span><h3>Organisasi tidak ditemukan</h3><p>Coba kata kunci atau kategori lain.</p></div>}
            </div>
          )}
        </section>
      </main>

      {showCreateForm && (
        <div className="modal-backdrop" onMouseDown={() => setShowCreateForm(false)}>
          <form className="detail-modal form-modal" onSubmit={createOrganization} onMouseDown={(event) => event.stopPropagation()}>
            <button type="button" className="close-button" onClick={() => setShowCreateForm(false)} aria-label="Tutup"><Icon name="close" /></button>
            <p className="eyebrow">KEGIATAN BARU</p>
            <h2>Tambah kegiatan</h2>
            <label>Nama kegiatan<input required maxLength="100" value={newOrganization.nama} onChange={(event) => setNewOrganization({ ...newOrganization, nama: event.target.value })} placeholder="Contoh: UKM Fotografi" /></label>
            <label>Kategori<select value={newOrganization.jenis} onChange={(event) => setNewOrganization({ ...newOrganization, jenis: event.target.value })}>
              {Object.entries(jenisConfig).map(([value, config]) => <option key={value} value={value}>{config.label}</option>)}
            </select></label>
            <label>Nama ketua<input required maxLength="100" value={newOrganization.ketua} onChange={(event) => setNewOrganization({ ...newOrganization, ketua: event.target.value })} placeholder="Nama ketua kegiatan" /></label>
            <div className="form-row">
              <label>Tahun berdiri<input type="number" min="1900" max="2100" value={newOrganization.tahunBerdiri} onChange={(event) => setNewOrganization({ ...newOrganization, tahunBerdiri: event.target.value })} placeholder="Opsional" /></label>
              <label>Jumlah anggota<input required type="number" min="0" value={newOrganization.jumlahAnggota} onChange={(event) => setNewOrganization({ ...newOrganization, jumlahAnggota: event.target.value })} /></label>
            </div>
            {formError && <p className="form-error" role="alert">{formError}</p>}
            <button className="join-button" type="submit" disabled={formLoading}>{formLoading ? 'Menyimpan...' : 'Simpan kegiatan'}</button>
          </form>
        </div>
      )}

      {selected && (
        <div className="modal-backdrop" onMouseDown={() => setSelected(null)}>
          <section className="detail-modal" role="dialog" aria-modal="true" aria-label="Detail organisasi" onMouseDown={(event) => event.stopPropagation()}>
            <button className="close-button" onClick={() => setSelected(null)} aria-label="Tutup"><Icon name="close" /></button>
            {(() => { const config = jenisConfig[selected.jenis] || jenisConfig.akademik; return (
              <>
                <div className={`category-icon modal-icon ${config.className}`}>{config.icon}</div>
                <span className={`badge ${config.className}`}>{config.label}</span>
                <h2>{selected.nama}</h2>
                <div className="detail-list">
                  <div><span>Ketua organisasi</span><strong>{selected.ketua}</strong></div>
                  <div><span>Jumlah anggota</span><strong>{selected.jumlahAnggota} orang</strong></div>
                  <div><span>Tahun berdiri</span><strong>{selected.tahunBerdiri || 'Tidak tercatat'}</strong></div>
                  <div><span>ID organisasi</span><strong>#{selected.id}</strong></div>
                </div>
                <div className="modal-actions">
                  <button className={`join-button ${joinedIds.has(selected.id) ? 'joined' : ''}`} onClick={() => toggleMembership(selected)} disabled={actionLoading}>
                    {joinedIds.has(selected.id) ? 'Keluar' : 'Bergabung'} {actionLoading && <span className="spinner" />}
                  </button>
                </div>
              </>
            )})()}
          </section>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}