// import { samplePcbData } from "./sample-pcbdata";
import "./App.css";
import { useEffect, useState } from "react";
import FileUploader from "./components/FileUploader";
import { PcbViewer, type PcbData } from "./pcb-viewer";

const RendererOptions = {
  layerView: "F",
  showPads: true,
  showTracks: true,
  showZones: true,
  showSilkscreen: true,
  showFabrication: true,
  showFootprintDrawings: true,
  showReferences: true,
  showValues: true,
  redrawOnDrag: true,
};

function App() {
  const [file, setFile] = useState<ArrayBuffer>();
  const [pcb, setPcb] = useState<PcbData>();

  useEffect(() => {
    if (!file) return;
    const pcb = arrayBufferToObject(file);
    setPcb(pcb);
  }, [file]);

  return (
    <main>
      {!file && <FileUploader onFileLoad={setFile} />}
      {pcb && (
        <div className="flex-col">
        <PcbViewer
          pcbdata={pcb}
          onSelectionChange={(f) => console.log(f)}
          options={{
            ...RendererOptions,
            layerView: "F",
          }}
        />
        <PcbViewer
          pcbdata={pcb}
          onSelectionChange={(f) => console.log(f)}
          options={{
            ...RendererOptions,
            layerView: "B",
          }}
        />
        </div>
      )}
    </main>
  );
}

function arrayBufferToObject(buffer: ArrayBuffer) {
  const decoder = new TextDecoder("utf-8");
  const jsonString = decoder.decode(buffer);
  return JSON.parse(jsonString);
}

export default App;
