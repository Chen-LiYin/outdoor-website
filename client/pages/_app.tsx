// pages/_app.js
import "../styles/globals.css";
import Nav from "../components/Nav";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { MobileProvider } from "../src/MobileContext";

export default function MyApp({ Component, pageProps }) {
  return (
    <div className=" font-noto-serif">
      <MobileProvider>
        <Header />
        <Nav />
        <Component {...pageProps} />
        {/* Footer */}
        <Footer />
      </MobileProvider>
    </div>
  );
}
