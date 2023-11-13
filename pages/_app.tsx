// pages/_app.js
import "../styles/globals.css";
import Nav from "../components/Nav";
import Header from "../components/Header";

export default function MyApp({ Component, pageProps }) {
  return (
    <div className=" font-noto-serif">
      <Header />
      <Nav />
      <Component {...pageProps} />
    </div>
  );
}
