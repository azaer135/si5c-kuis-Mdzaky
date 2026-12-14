import { useEffect, useState } from 'react';

// const prodi = [
//   { _id: '1', kode: 'AK', nama: 'Sistem Informasi' },
//   { _id: '2', kode: 'OL', nama: 'Teknik Informatika' },
//   { _id: '3', kode: 'TE', nama: 'Teknik Elektro'},
// ];

function TabelProdi({ data }) {
  return (
    <div className="kartu tabel-wrap">
      <table>
        <thead>
          <tr><th>Kode</th><th>Nama</th></tr>
        </thead>
        <tbody>
          {data.map((p) => (
            <tr key={p._id}>
              <td><b>{p.kode}</b></td>
              <td>{p.nama}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [prodi, setProdi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // akses backend prodi
  useEffect(() => {
    fetch('/api/prodi')// panggil API prodi
      .then((res) => {
        if (!res.ok) throw new Error(`Gagal memuat (HTTP ${res.status})`);
        return res.json();
      })
      .then((data) => setProdi(data))// respon disimpan dalam state prodi
      .catch((err) => setError(err.message))// jika ada eror, error dismpan ke dalam state error
      .finally(() => setLoading(false));// mengubah value loading menjadi false
  }, []);
  return (
    <main className="konten">
      <h1>Program Studi</h1>
      <p className="redup">Ada {prodi.length} prodi.</p>
      <ul>
        {prodi.map((p) => (
          <li key={p._id}>{p.kode} — {p.nama}</li>
        ))}
      </ul>
      <TabelProdi data={prodi} />
    </main>
  );
}