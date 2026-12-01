import "bootstrap/dist/css/bootstrap.min.css";
import "./styles.css";
import { transpilePhpToJs } from "./transpilador";

const phpInput = document.getElementById("phpInput");
const jsOutput = document.getElementById("jsOutput");
const btnConvertir = document.getElementById("btnConvertir");
const btnLimpiar = document.getElementById("btnLimpiar");
const btnCopiarPhp = document.getElementById("btnCopiarPhp");
const btnCopiarJs = document.getElementById("btnCopiarJs");
const alertaBox = document.getElementById("alertaBox");

function mostrarAlerta(mensaje, tipo = "info") {
  alertaBox.innerHTML = `
    <div class="alert alert-${tipo} alert-dismissible fade show mb-0" role="alert">
      ${mensaje}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Cerrar"></button>
    </div>
  `;
}

function convertirCodigo(mostrarExito = true) {
  const resultado = transpilePhpToJs(phpInput.value);

  if (!resultado.ok) {
    jsOutput.value = "";
    mostrarAlerta(`<strong>Error:</strong> ${resultado.error}`, "danger");
    return;
  }

  jsOutput.value = resultado.codigo;
  if (mostrarExito) {
    mostrarAlerta("<strong>¡Conversión exitosa!</strong> El código PHP se transformó a JS.", "success");
  }
}

function limpiarCampos() {
  phpInput.value = "";
  jsOutput.value = "";
  phpInput.focus();
  mostrarAlerta("<strong>Listo:</strong> Se limpiaron ambos recuadros correctamente.", "info");
}

async function copiarTexto(textareaElement, nombreCodigo) {
  const texto = textareaElement.value.trim();

  if (!texto) {
    mostrarAlerta(`<strong>Aviso:</strong> No hay código ${nombreCodigo} para copiar.`, "warning");
    return;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto);
    } else {
      textareaElement.select();
      document.execCommand("copy");
      window.getSelection()?.removeAllRanges();
    }

    mostrarAlerta(`<strong>¡Copiado!</strong> El código ${nombreCodigo} se copió al portapapeles.`, "success");
  } catch (err) {
    mostrarAlerta(`<strong>Error:</strong> No se pudo copiar el código ${nombreCodigo}.`, "danger");
  }
}

btnConvertir.addEventListener("click", () => convertirCodigo(true));
btnLimpiar.addEventListener("click", limpiarCampos);

btnCopiarPhp.addEventListener("click", () => {
  copiarTexto(phpInput, "PHP");
});

btnCopiarJs.addEventListener("click", () => {
  copiarTexto(jsOutput, "JS");
});

if (phpInput.value.trim()) {
  convertirCodigo(false);
}