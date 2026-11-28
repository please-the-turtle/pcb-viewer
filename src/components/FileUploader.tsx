import { useState, type ChangeEvent } from "react";

function FileUploader({
  onFileLoad,
}: {
  onFileLoad: (file: ArrayBuffer) => void;
}) {
  const [fileName, setFileName] = useState<string>("");

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);

    const reader = new FileReader();

    // Событие срабатывает, когда чтение файла завершено
    reader.onload = (event) => {
      const fileContent = event.target?.result as ArrayBuffer;
      onFileLoad && onFileLoad(fileContent);
    };

    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="file-loader">
      <p>Выберите файл: </p>

      <input
        type="file"
        onChange={handleFileChange}
        accept=".json, *"
      />

      {fileName && (
        <p>
          Выбран файл: <strong>{fileName}</strong>
        </p>
      )}
    </div>
  );
}

export default FileUploader;
