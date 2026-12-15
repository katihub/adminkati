import { downloadBlob } from "./download-file"

export function exporterCsv(
  filename: string,
  entetes: string[],
  lignes: Array<Array<string | number | null | undefined>>,
) {
  const cellule = (value: string | number | null | undefined) => {
    let texte = value === null || value === undefined ? "" : String(value)
    if (/^[\t\r\n ]*[=+\-@]/.test(texte)) texte = `'${texte}`
    return `"${texte.replaceAll('"', '""')}"`
  }
  const contenu = [entetes, ...lignes].map(ligne => ligne.map(cellule).join(",")).join("\r\n")
  downloadBlob(new Blob(["\uFEFF", contenu], { type: "text/csv;charset=utf-8" }), filename)
}
