import { DOMParser } from "xmldom";
import * as xpath from "xpath";

function parseAlbumXML(xmlString: string) {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, "text/xml");

  // Using xpath to find the div element
  const widgetDivs = xpath.select(
    "//div[contains(@class, 'pa-gallery-player-widget')]",
    xmlDoc
  ) as Element[];
  if (widgetDivs.length === 0) {
    throw new Error("Failed to find the widget div in the XML.");
  }
  const widgetDiv = widgetDivs[0];

  const link = widgetDiv.getAttribute("data-link");
  const title = widgetDiv.getAttribute("data-title");
  const description = widgetDiv.getAttribute("data-description");

  // Ensure that xpath.select returns an array of nodes
  const objectNodes = xpath.select("//object", xmlDoc) as Element[];
  const objects = objectNodes.map((obj) => obj.getAttribute("data"));

  return {
    link,
    title,
    description,
    objects,
  };
}

const xmlStrings = [
  `
  <script src="https://cdn.jsdelivr.net/npm/publicalbum@latest/embed-ui.min.js" async></script>
  <div class="pa-gallery-player-widget" style="width:100%; height:480px; display:none;"
    data-link="https://photos.app.goo.gl/rzezsN2QvktH2FTJ7"
    data-title="2024.2.2-2.5 舊好茶"
    data-description="492 new items added to shared album"
    data-delay="2">
    <object data="https://lh3.googleusercontent.com/pw/AP1GczODWCOUV0CPITjKcLpiW4ZKo4cgr6iYQ5RcAmQpiF9wraEeCcDdan1drBYMyqP8XdregSUc0qWBP9vWEv1h-BtIeHylf7t99KHT7xgDOupiJ_jBgVNi=w1920-h1080"></object>
    <object data="https://lh3.googleusercontent.com/pw/AP1GczNY9l_xP4LmjQgi_n5fznPnGrSLb1oA4hzzE2dpK_dfuUNDJTn5T8ST6Y1EcVmfAf4_JtGVNc4IlJG0sNsVp9HHS9cV26FnWVVhV--URr9OIzUuMYI=w1920-h1080"></object>
  </div>
  `,
  `
  <script src="https://cdn.jsdelivr.net/npm/publicalbum@latest/embed-ui.min.js" async></script>
  <div class="pa-gallery-player-widget" style="width:100%; height:480px; display:none;"
    data-link="https://photos.app.goo.gl/aY1frmwhuJpku9Pp9"
    data-title="2024.5.4-5 碧峽灣毒龍潭"
    data-description="498 new items added to shared album">
    <object data="https://lh3.googleusercontent.com/pw/AP1GczOykZG9HMz6Uth7_L9J_5kg1AFNSCvnUOdqNAvYHu_whYMgS5vTrfw4xN6CU43klqCMEqtQtVuzfSes1eE6kiu84jKzIqStoneru6YVJgUWjz7ejTU=w1920-h1080"></object>
    <object data="https://lh3.googleusercontent.com/pw/AP1GczO7MIzK5TyPmnoSJahMDaDbCUdlLkUzKjhFOzErdF_b8bh_Xzg_xAEOzGDZgd6AobzZOh3lxJNVCr99kljb12ydonSDOCAlpKv7wR-Xz0ScFsQ7ew5B=w1920-h1080"></object>
  </div>
  `,
];

const albumsData = xmlStrings.map(parseAlbumXML);

export default albumsData;
