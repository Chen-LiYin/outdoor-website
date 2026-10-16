// pages/_app.js
import "../styles/globals.css";
import Nav from "../components/Nav";
import Header from "../components/Header";
import Footer from "../components/Footer";
import BackToTop from "../components/BackToTop";
import { MobileProvider } from "../src/MobileContext";
import { useRouter } from "next/router";

export default function MyApp({ Component, pageProps }) {
  const router = useRouter();

  // Define a condition to check if the current route is the dashboard
  const isDashboard = router.pathname.includes("/Dashboard");

  return (
    <div className=" font-noto-serif">
      <MobileProvider>
        <Header />
        {/* Conditionally render the Nav component */}
        {!isDashboard && <Nav />}
        <Component {...pageProps} />
        {/* Footer */}
        {!isDashboard && <Footer />}
        {!isDashboard && <BackToTop />}
      </MobileProvider>
    </div>
  );
}
