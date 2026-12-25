// Homework support bookings are in the Gem AI portal now. This address only
// sends old links and bookmarks there.
const PORTAL_URL = 'https://gemai.gemkidsacademy.com.au/'

export default function App() {
  return (
    <main className="moved">
      <h1>Homework support has moved</h1>
      <p>
        Parents can now book homework support in the Gem AI portal. Log in with
        the email address the centre has for you.
      </p>
      <a className="main-link" href={PORTAL_URL}>Go to the Gem AI portal</a>
      <p>
        Centre staff: <a href={`${PORTAL_URL}admin`}>open the admin portal</a>
      </p>
    </main>
  )
}
