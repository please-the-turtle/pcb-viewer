# React компонент для просмотра схем печатных плат
Построен на основе проекта https://github.com/openscopeproject/interactivehtmlbom

Пример использования можно найти в App.tsx:

```tsx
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
```

Читает файлы .json в каталогах samples/*. Такие файлы хранят объект `pcbdata` из файла `ibom.html`. 

<img width="1501" height="984" alt="{D68E4D64-2E5B-4CE1-B2F6-9C9B18F1B51D}" src="https://github.com/user-attachments/assets/edf3bbed-a2d5-43c3-b932-e06832506e8b" />
