import "./App.css";
import { useEffect, useState } from "react";
import FileUploader from "./components/FileUploader";
import { PcbViewer, type PcbData, type RendererOptions } from "./pcb-viewer";

const RendererOpts: Partial<RendererOptions> = {
  layerView: "FB",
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
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!file) return;
    setPcb(undefined);
    setLoading(true);
    drawPcb();
  }, [file]);

  async function drawPcb() {
    if (!file) return;

    const pcb = arrayBufferToObject(file);
    setPcb(pcb);
    setLoading(false);
  }

  return (
    <main>
      <FileUploader onFileLoad={setFile} />
      {/* <button type="button" onClick={() => setPcb(undefined)}>
        Reset
      </button> */}
      {loading && <div className="file-loader">Загрузка...</div>}
      {pcb && (
        <div className="flex-col">
          <PcbViewer
            pcbdata={pcb}
            onSelectionChange={(f) => console.log(f)}
            options={{
              ...RendererOpts,
              layerView: "F",
            }}
          />
          <PcbViewer
            pcbdata={pcb}
            onSelectionChange={(f) => console.log(f)}
            options={{
              ...RendererOpts,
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
