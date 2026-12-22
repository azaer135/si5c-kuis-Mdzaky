import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

const API_KEY = 'alamak_12';
const defaultCategoryIcons = { akademik: '🎓', olahraga: '🏀', seni: '🎨', sosial: '🤝' };
const categoryIconOptions = [
  { icon: '🏷️', label: 'Umum' },
  { icon: '🎓', label: 'Akademik' },
  { icon: '🏀', label: 'Olahraga' },
  { icon: '🎨', label: 'Seni' },
  { icon: '🤝', label: 'Sosial' },
  { icon: '🌱', label: 'Lingkungan' },
  { icon: '💻', label: 'Teknologi' },
  { icon: '🎵', label: 'Musik' },
  { icon: '📚', label: 'Literasi' },
  { icon: '🏆', label: 'Prestasi' },
];

async function readApiResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Respons server bukan JSON (HTTP ${response.status}). Pastikan backend berjalan.`);
  }
  return response.json();
}

function sessionHeaders() {
  const token = localStorage.getItem('sessionToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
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
  const [categories, setCategories] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [activeView, setActiveView] = useState('organizations');
  const [memberSearch, setMemberSearch] = useState('');
  const [memberFilter, setMemberFilter] = useState('semua');
  const [memberLoading, setMemberLoading] = useState(false);
  const [memberError, setMemberError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('semua');
  const [selected, setSelected] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const [categoryDraft, setCategoryDraft] = useState({ id: '', nama: '', slug: '', icon: '🏷️' });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [newOrganization, setNewOrganization] = useState({
    nama: '', kategoriId: '', ketua: '', tahunBerdiri: '', jumlahAnggota: '0',
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);
  async function loadOrganizations() {
    setLoading(true);
    setMemberLoading(true);
    setError(null);
    setMemberError('');
    try {
      const [organizationResponse, categoryResponse, memberResponse] = await Promise.all([
        fetch('/api/student-organizations', { headers: sessionHeaders() }),
        fetch('/api/categories'),
        fetch('/api/members', { headers: sessionHeaders() }),
      ]);
      if (!organizationResponse.ok) throw new Error(`Gagal memuat organisasi (HTTP ${organizationResponse.status})`);
      if (!categoryResponse.ok) throw new Error(`Gagal memuat kategori (HTTP ${categoryResponse.status})`);
      if (!memberResponse.ok) {
        const message = `Gagal memuat anggota (HTTP ${memberResponse.status})`;
        setMemberError(message);
        throw new Error(message);
      }
      const [organizationData, categoryData, memberData] = await Promise.all([
        readApiResponse(organizationResponse),
        readApiResponse(categoryResponse),
        readApiResponse(memberResponse),
      ]);
      setOrganizations(organizationData);
      setCategories(categoryData);
      setMemberships(memberData);
      setNewOrganization((current) => ({
        ...current,
        kategoriId: current.kategoriId || categoryData[0]?.id || '',
      }));
    } catch (err) {
      setError(err.message);
      setMemberError(err.message);
    } finally {
      setLoading(false);
      setMemberLoading(false);
    }
  }

  useEffect(() => { void Promise.resolve().then(loadOrganizations); }, []);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return organizations.filter((item) => {
      const categorySlug = item.kategori?.slug || item.jenis;
      const matchesFilter = filter === 'semua' || categorySlug === filter;
      const matchesSearch = !keyword || [item.nama, item.ketua, item.kategori?.nama, item.jenis].some((value) =>
        String(value).toLowerCase().includes(keyword)
      );
      return matchesFilter && matchesSearch;
    });
  }, [organizations, search, filter]);

  const filteredMemberships = useMemo(() => {
    const keyword = memberSearch.trim().toLowerCase();
    return memberships.filter((membership) => {
      const matchesOwner = memberFilter === 'semua' || membership.isCurrentUser;
      const matchesSearch = !keyword || [
        membership.nama,
        membership.kelas,
        membership.organisasi?.nama,
        membership.organisasi?.kategori?.nama,
      ].some((value) => String(value || '').toLowerCase().includes(keyword));
      return matchesOwner && matchesSearch;
    });
  }, [memberships, memberSearch, memberFilter]);

  const currentUserMemberships = memberships.filter((membership) => membership.isCurrentUser);
  const memberOrganizationCount = new Set(memberships.map((membership) => membership.organisasi?.id)).size;
  const joinedIds = new Set(currentUserMemberships.map((membership) => membership.organisasi?.id));

  const totalMembers = organizations.reduce((sum, item) => sum + (item.jumlahAnggota || 0), 0);
  const userInitials = (currentUser?.nama || 'Siswa').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();

  async function logout() {
    const token = localStorage.getItem('sessionToken');
    if (token) {
      try {
        await fetch('/api/auth/logout', { method: 'POST', headers: sessionHeaders() });
      } catch {
        // Hapus sesi lokal meskipun server tidak bisa dijangkau.
      }
    }
    localStorage.removeItem('studentUser');
    localStorage.removeItem('sessionToken');
    navigate('/login', { replace: true });
  }

  async function toggleMembership(item) {
    const joined = memberships.some((membership) => membership.isCurrentUser && membership.organisasi?.id === item.id);
    setActionLoading(true);
    setToast(null);
    try {
      const response = await fetch(`/api/student-organizations/${item.id}/${joined ? 'leave' : 'join'}`, {
        method: 'POST',
        headers: {
          'x-api-key': 'alamak_12',
          ...sessionHeaders(),
        },
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Gagal mengubah keanggotaan');

      const updated = result.data;
      setOrganizations((current) => current.map((organization) =>
        organization.id === updated.id ? updated : organization
      ));
      setSelected((current) => current?.id === updated.id ? updated : current);
      await loadOrganizations();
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
        kategoriId: newOrganization.kategoriId,
        ketua: newOrganization.ketua.trim(),
        jumlahAnggota: Number(newOrganization.jumlahAnggota),
      };
      if (newOrganization.tahunBerdiri) payload.tahunBerdiri = Number(newOrganization.tahunBerdiri);

      const response = await fetch('/api/student-organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY, ...sessionHeaders() },
        body: JSON.stringify(payload),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Gagal menambahkan kegiatan');

      setOrganizations((current) => [...current, result.data]);
      setShowCreateForm(false);
      setNewOrganization({ nama: '', kategoriId: categories[0]?.id || '', ketua: '', tahunBerdiri: '', jumlahAnggota: '0' });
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
        headers: { 'x-api-key': API_KEY, ...sessionHeaders() },
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Gagal menghapus kegiatan');

      setOrganizations((current) => current.filter((organization) => organization.id !== item.id));
      setSelected((current) => current?.id === item.id ? null : current);
      setMemberships((current) => current.filter((membership) => membership.organisasi?.id !== item.id));
      setToast(`${item.nama} berhasil dihapus`);
      window.setTimeout(() => setToast(null), 2600);
    } catch (err) {
      setToast(err.message);
      window.setTimeout(() => setToast(null), 2600);
    } finally {
      setActionLoading(false);
    }
  }

  async function removeMember(membership) {
    if (!window.confirm(`Keluarkan ${membership.nama} dari ${membership.organisasi.nama}?`)) return;
    setActionLoading(true);
    setToast(null);
    try {
      const response = await fetch(`/api/members/${membership.id}`, {
        method: 'DELETE',
        headers: { 'x-api-key': API_KEY, ...sessionHeaders() },
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Gagal mengeluarkan anggota');
      setMemberships((current) => current.filter((entry) => entry.id !== membership.id));
      await loadOrganizations();
      setToast(`${membership.nama} dikeluarkan dari ${membership.organisasi.nama}`);
      window.setTimeout(() => setToast(null), 2600);
    } catch (err) {
      setToast(err.message);
      window.setTimeout(() => setToast(null), 2600);
    } finally {
      setActionLoading(false);
    }
  }

  function editCategory(category = null) {
    setCategoryError('');
    setCategoryDraft(category
      ? { id: category.id, nama: category.nama, slug: category.slug, icon: categoryIconOptions.some((option) => option.icon === category.icon) ? category.icon : '🏷️' }
      : { id: '', nama: '', slug: '', icon: '🏷️' });
    setShowCategoryForm(true);
  }

  async function saveCategory(event) {
    event.preventDefault();
    setCategoryLoading(true);
    setCategoryError('');
    try {
      const editing = Boolean(categoryDraft.id);
      const response = await fetch(`/api/categories${editing ? `/${categoryDraft.id}` : ''}`, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY },
        body: JSON.stringify({ nama: categoryDraft.nama.trim(), slug: categoryDraft.slug.trim(), icon: categoryDraft.icon.trim() }),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Gagal menyimpan kategori');
      await loadOrganizations();
      setCategoryDraft({ id: '', nama: '', slug: '', icon: '🏷️' });
      setToast(editing ? 'Kategori berhasil diperbarui' : 'Kategori berhasil ditambahkan');
      window.setTimeout(() => setToast(null), 2600);
    } catch (err) {
      setCategoryError(err.message);
    } finally {
      setCategoryLoading(false);
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`Hapus kategori ${category.nama}?`)) return;
    setCategoryLoading(true);
    setCategoryError('');
    try {
      const response = await fetch(`/api/categories/${category.id}`, {
        method: 'DELETE',
        headers: { 'x-api-key': API_KEY },
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Gagal menghapus kategori');
      await loadOrganizations();
      setToast(`${category.nama} berhasil dihapus`);
      window.setTimeout(() => setToast(null), 2600);
    } catch (err) {
      setCategoryError(err.message);
    } finally {
      setCategoryLoading(false);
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
          <button className={`nav-item ${activeView === 'organizations' ? 'active' : ''}`} onClick={() => setActiveView('organizations')}><Icon name="grid" /><span>Organisasi</span></button>
          <button className={`nav-item ${activeView === 'members' ? 'active' : ''}`} onClick={() => setActiveView('members')}><Icon name="users" /><span>Anggota</span></button>
        </nav>
        <div className="profile">
          <div className="avatar">{userInitials}</div>
          <div className="profile-info"><strong>{currentUser?.nama || 'Pengguna'}</strong><small>{currentUser?.role === 'admin' ? 'Administrator' : currentUser?.kelas ? `Kelas ${currentUser.kelas}` : 'Mahasiswa'}</small></div>
          <button className="logout-button" onClick={logout}>Keluar</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">{activeView === 'members' ? 'KOMUNITAS KAMPUS' : 'DASHBOARD UKM'}</p>
            <h1>{activeView === 'members' ? 'Daftar Anggota' : 'Organisasi Mahasiswa'}</h1>
          </div>
          {activeView === 'members' ? (
            <div className="topbar-actions">
              <button className="refresh-button" onClick={loadOrganizations} disabled={memberLoading}>
                <Icon name="refresh" size={18} /> <span>Refresh anggota</span>
              </button>
            </div>
          ) : (
            <div className="topbar-actions">
              <button className="refresh-button" onClick={loadOrganizations} disabled={loading}>
                <Icon name="refresh" size={18} /> <span>Refresh</span>
              </button>
              <button className="refresh-button" onClick={() => editCategory()}>
                <span>Kelola kategori</span>
              </button>
              <button className="add-button" onClick={() => { setFormError(''); setShowCreateForm(true); }} disabled={!categories.length}>
                <span aria-hidden="true">＋</span> Tambah kegiatan
              </button>
            </div>
          )}
        </header>

        {activeView === 'members' ? (
          <>
            <section className="stats-grid member-stats">
              <article className="stat-card"><div className="stat-icon purple"><Icon name="users" /></div><div><span>Total Keanggotaan</span><strong>{memberships.length}</strong></div></article>
              <article className="stat-card"><div className="stat-icon green"><Icon name="grid" /></div><div><span>Organisasi Beranggota</span><strong>{memberOrganizationCount}</strong></div></article>
              <article className="stat-card"><div className="stat-icon orange">✨</div><div><span>Keanggotaan Saya</span><strong>{currentUserMemberships.length}</strong></div></article>
            </section>

            <section className="directory member-directory">
              <div className="directory-header">
                <div><h2>Direktori anggota</h2><p>{filteredMemberships.length} dari {memberships.length} keanggotaan tercatat</p></div>
                <div className="search-box"><Icon name="search" size={18} /><input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="Cari nama, kelas, atau organisasi..." /></div>
              </div>
              <div className="member-toolbar">
                <div className="filters" role="group" aria-label="Filter anggota">
                  <button className={memberFilter === 'semua' ? 'active' : ''} onClick={() => setMemberFilter('semua')}>Semua anggota</button>
                  <button className={memberFilter === 'saya' ? 'active' : ''} onClick={() => setMemberFilter('saya')}>Keanggotaan saya</button>
                </div>
                <span className="member-private-note">Data dari tombol Bergabung</span>
              </div>

              {memberLoading && <div className="state-box"><span className="spinner"/><p>Memuat daftar anggota...</p></div>}
              {!memberLoading && memberError && <div className="state-box error"><strong>Daftar anggota belum dapat dimuat</strong><p>{memberError}</p><button onClick={loadOrganizations}>Coba lagi</button></div>}
              {!memberLoading && !memberError && filteredMemberships.length > 0 && (
                <div className="member-list">
                  {filteredMemberships.map((membership) => {
                    const initials = membership.nama.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
                    const organizationCategory = membership.organisasi?.kategori;
                    return (
                      <article className="member-row" key={membership.id}>
                        <div className="member-avatar">{initials}</div>
                        <div className="member-person"><strong>{membership.nama}{membership.isCurrentUser && <span className="member-you">Anda</span>}</strong><small>Kelas {membership.kelas}</small></div>
                        <div className="member-organization"><span>Organisasi</span><strong>{membership.organisasi?.nama || 'Organisasi tidak tersedia'}</strong></div>
                        <span className={`badge ${organizationCategory?.slug || ''}`}>{organizationCategory?.icon || '🏷️'} {organizationCategory?.nama || 'Kategori'}</span>
                        <time className="member-date" dateTime={membership.joinedAt}>{new Date(membership.joinedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
                        {currentUser?.role === 'admin' && <button className="member-remove-button" disabled={actionLoading} onClick={() => removeMember(membership)}>Keluarkan</button>}
                      </article>
                    );
                  })}
                </div>
              )}
              {!memberLoading && !memberError && filteredMemberships.length === 0 && (
                <div className="empty-state member-empty"><span>♧</span><h3>{memberSearch || memberFilter === 'saya' ? 'Anggota tidak ditemukan' : 'Belum ada anggota terdaftar'}</h3><p>{memberSearch || memberFilter === 'saya' ? 'Coba ubah pencarian atau filter.' : 'Mahasiswa yang menekan Bergabung akan muncul di halaman ini.'}</p></div>
              )}
            </section>
          </>
        ) : (
          <>
        <section className="stats-grid">
          <article className="stat-card"><div className="stat-icon purple"><Icon name="grid" /></div><div><span>Total Organisasi</span><strong>{organizations.length}</strong></div></article>
          <article className="stat-card"><div className="stat-icon green"><Icon name="users" /></div><div><span>Total Anggota</span><strong>{totalMembers}</strong></div></article>
          <article className="stat-card"><div className="stat-icon orange">🏆</div><div><span>Kategori</span><strong>{categories.length}</strong></div></article>
        </section>

        <section className="directory" id="directory">
          <div className="directory-header">
            <div><h2>Daftar Organisasi</h2><p>{filtered.length} organisasi ditampilkan</p></div>
            <div className="search-box"><Icon name="search" size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari organisasi atau ketua..." /></div>
          </div>

          <div className="filters" role="group" aria-label="Filter jenis organisasi">
            {['semua', ...categories.map((category) => category.slug)].map((slug) => {
              const category = categories.find((item) => item.slug === slug);
              return (
              <button key={slug} className={filter === slug ? 'active' : ''} onClick={() => setFilter(slug)}>
                {slug === 'semua' ? 'Semua' : `${category?.icon || defaultCategoryIcons[slug] || '🏷️'} ${category?.nama || slug}`}
              </button>
              );
            })}
          </div>

          {loading && <div className="state-box"><span className="spinner"/><p>Memuat data organisasi...</p></div>}
          {!loading && error && <div className="state-box error"><strong>Terjadi kesalahan</strong><p>{error}</p><button onClick={loadOrganizations}>Coba lagi</button></div>}
          {!loading && !error && (
            <div className="card-grid">
              {filtered.map((item) => {
                const slug = item.kategori?.slug || item.jenis;
                const category = item.kategori || categories.find((entry) => entry.id === item.kategoriId);
                const categoryLabel = category?.nama || item.jenis || 'Tanpa kategori';
                const categoryIcon = category?.icon || defaultCategoryIcons[slug] || '🏷️';
                return (
                  <article className="organization-card" key={item.id} onClick={() => setSelected(item)}>
                    <div className="card-top">
                      <div className={`category-icon ${slug}`}>{categoryIcon}</div>
                      <span className={`badge ${slug}`}>{categoryLabel}</span>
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
                      {(item.canDelete || currentUser?.role === 'admin') && <button className="delete-button" aria-label={`Hapus ${item.nama}`} title="Hapus kegiatan" disabled={actionLoading} onClick={(event) => { event.stopPropagation(); deleteOrganization(item); }}>Hapus</button>}
                    </div>
                  </article>
                );
              })}
              {filtered.length === 0 && <div className="empty-state"><span>⌕</span><h3>Organisasi tidak ditemukan</h3><p>Coba kata kunci atau kategori lain.</p></div>}
            </div>
          )}
        </section>
          </>
        )}
      </main>

      {showCreateForm && (
        <div className="modal-backdrop" onMouseDown={() => setShowCreateForm(false)}>
          <form className="detail-modal form-modal" onSubmit={createOrganization} onMouseDown={(event) => event.stopPropagation()}>
            <button type="button" className="close-button" onClick={() => setShowCreateForm(false)} aria-label="Tutup"><Icon name="close" /></button>
            <p className="eyebrow">KEGIATAN BARU</p>
            <h2>Tambah kegiatan</h2>
            <label>Nama kegiatan<input required maxLength="100" value={newOrganization.nama} onChange={(event) => setNewOrganization({ ...newOrganization, nama: event.target.value })} placeholder="Contoh: UKM Fotografi" /></label>
            <label>Kategori<select required value={newOrganization.kategoriId} onChange={(event) => setNewOrganization({ ...newOrganization, kategoriId: event.target.value })}>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.icon} {category.nama}</option>)}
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

      {showCategoryForm && (
        <div className="modal-backdrop" onMouseDown={() => setShowCategoryForm(false)}>
          <section className="detail-modal category-modal" role="dialog" aria-modal="true" aria-label="Kelola kategori" onMouseDown={(event) => event.stopPropagation()}>
            <button className="close-button" onClick={() => setShowCategoryForm(false)} aria-label="Tutup"><Icon name="close" /></button>
            <p className="eyebrow">DATA MASTER</p>
            <h2>Kelola kategori</h2>
            <form className="category-form" onSubmit={saveCategory}>
              <label>Nama kategori<input required maxLength="60" value={categoryDraft.nama} onChange={(event) => setCategoryDraft({ ...categoryDraft, nama: event.target.value })} placeholder="Contoh: Lingkungan" /></label>
              <label>Slug<input required maxLength="60" pattern="[a-zA-Z0-9-]+" value={categoryDraft.slug} onChange={(event) => setCategoryDraft({ ...categoryDraft, slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} placeholder="contoh: lingkungan" /></label>
              <label>Ikon<select required value={categoryDraft.icon} onChange={(event) => setCategoryDraft({ ...categoryDraft, icon: event.target.value })}>
                {categoryIconOptions.map((option) => <option key={option.icon} value={option.icon}>{option.icon} {option.label}</option>)}
              </select></label>
              {categoryError && <p className="form-error" role="alert">{categoryError}</p>}
              <button className="join-button" type="submit" disabled={categoryLoading}>{categoryLoading ? 'Menyimpan...' : categoryDraft.id ? 'Simpan perubahan' : 'Tambah kategori'}</button>
            </form>
            <div className="category-list">
              <h3>Kategori tersedia <span>{categories.length}</span></h3>
              {categories.map((category) => (
                <div className="category-row" key={category.id}>
                  <span className="category-row-icon">{category.icon || '🏷️'}</span>
                  <div><strong>{category.nama}</strong><small>{category.slug}</small></div>
                  <button type="button" onClick={() => editCategory(category)} disabled={categoryLoading}>Edit</button>
                  <button type="button" className="category-remove" onClick={() => deleteCategory(category)} disabled={categoryLoading}>Hapus</button>
                </div>
              ))}
              {categories.length === 0 && <p className="category-empty">Belum ada kategori.</p>}
            </div>
          </section>
        </div>
      )}

      {selected && (
        <div className="modal-backdrop" onMouseDown={() => setSelected(null)}>
          <section className="detail-modal" role="dialog" aria-modal="true" aria-label="Detail organisasi" onMouseDown={(event) => event.stopPropagation()}>
            <button className="close-button" onClick={() => setSelected(null)} aria-label="Tutup"><Icon name="close" /></button>
            {(() => {
              const slug = selected.kategori?.slug || selected.jenis;
              const category = selected.kategori || categories.find((entry) => entry.id === selected.kategoriId);
              const label = category?.nama || selected.jenis || 'Tanpa kategori';
              const icon = category?.icon || defaultCategoryIcons[slug] || '🏷️';
              return (
              <>
                <div className={`category-icon modal-icon ${slug}`}>{icon}</div>
                <span className={`badge ${slug}`}>{label}</span>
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
              );
            })()}
          </section>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}