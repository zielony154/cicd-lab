import { Route, Routes, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';

interface User {
  email: string;
  name: string;
}

function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/user')
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Not logged in');
      })
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  return { user, loading };
}

function NavBar({ user }: { user: User | null }) {
  return (
    <nav style={{ padding: '12px 24px', borderBottom: '1px solid #ddd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div style={{ display: 'flex', gap: 16 }}>
        <Link to="/">Home</Link>
        <Link to="/public">Public</Link>
        <Link to="/protected">Protected</Link>
      </div>
      <div>
        {user ? (
          <span>
            {user.name} ({user.email}) | <a href="/logout">Wyloguj</a>
          </span>
        ) : (
          <a href="/login">Zaloguj przez Google</a>
        )}
      </div>
    </nav>
  );
}

function Home() {
  const { user, loading } = useUser();

  return (
    <div style={{ fontFamily: 'system-ui' }}>
      <NavBar user={user} />
      <div style={{ padding: 24 }}>
        <h1>CICD Lab</h1>
        <p>Mini-infrastruktura: FastAPI + React (Nx) + Nginx + OAuth2</p>

        {loading ? (
          <p>Sprawdzam sesje...</p>
        ) : user ? (
          <div style={{ padding: 16, background: '#e8f5e9', borderRadius: 8, marginTop: 16 }}>
            <p>Zalogowany jako: <strong>{user.name}</strong> ({user.email})</p>
          </div>
        ) : (
          <div style={{ padding: 16, background: '#fff3e0', borderRadius: 8, marginTop: 16 }}>
            <p>Nie jestes zalogowany</p>
          </div>
        )}
      </div>
    </div>
  );
}

function PublicPage() {
  const { user } = useUser();

  return (
    <div style={{ fontFamily: 'system-ui' }}>
      <NavBar user={user} />
      <div style={{ padding: 24 }}>
        <h1>Strona publiczna</h1>
        <p>Ta strona jest dostepna dla wszystkich - zalogowanych i niezalogowanych.</p>
        <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
      </div>
    </div>
  );
}

function ProtectedPage() {
  const { user, loading } = useUser();

  if (loading) {
    return (
      <div style={{ fontFamily: 'system-ui' }}>
        <NavBar user={null} />
        <div style={{ padding: 24 }}>
          <p>Ladowanie...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Redirect to 403
    window.location.href = '/403';
    return null;
  }

  return (
    <div style={{ fontFamily: 'system-ui' }}>
      <NavBar user={user} />
      <div style={{ padding: 24 }}>
        <h1>Strona chroniona</h1>
        <p>Witaj, <strong>{user.name}</strong>!</p>
        <p>Ta strona jest dostepna tylko dla zalogowanych uzytkownikow.</p>
        <div style={{ marginTop: 16, padding: 16, background: '#e3f2fd', borderRadius: 8 }}>
          <h3>Twoje dane z Google:</h3>
          <ul>
            <li>Email: {user.email}</li>
            <li>Imie: {user.name}</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function Forbidden() {
  const { user } = useUser();

  return (
    <div style={{ fontFamily: 'system-ui' }}>
      <NavBar user={user} />
      <div style={{ padding: 24 }}>
        <h1>Brak dostepu (403)</h1>
        <p>Nie masz uprawnien. Zaloguj sie.</p>
        <a
          href="/login"
          style={{
            display: 'inline-block',
            padding: '10px 14px',
            background: '#4285f4',
            color: 'white',
            textDecoration: 'none',
            borderRadius: 8,
            marginTop: 8,
          }}
        >
          Zaloguj przez Google
        </a>
      </div>
    </div>
  );
}

function NotFound() {
  const { user } = useUser();

  return (
    <div style={{ fontFamily: 'system-ui' }}>
      <NavBar user={user} />
      <div style={{ padding: 24 }}>
        <h1>404</h1>
        <p>Nie znaleziono strony.</p>
        <Link to="/">Wroc na strone glowna</Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/public" element={<PublicPage />} />
      <Route path="/protected" element={<ProtectedPage />} />
      <Route path="/403" element={<Forbidden />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
