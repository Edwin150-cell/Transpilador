export function transpilePhpToJs(phpCode) {
  const textoLimpio = (phpCode || "").trim();

  if (!textoLimpio) {
    return {
      ok: false,
      codigo: "",
      error: "Escribe algún código PHP antes de convertir.",
    };
  }

  // Validación extra: verificar apertura <?php
  if (!/^<\?php\b/i.test(textoLimpio)) {
    return {
      ok: false,
      codigo: "",
      error: "Error de escritura: el código PHP debe iniciar con <?php.",
    };
  }

  const llavesAbiertas = (textoLimpio.match(/\{/g) || []).length;
  const llavesCerradas = (textoLimpio.match(/\}/g) || []).length;
  if (llavesAbiertas !== llavesCerradas) {
    return {
      ok: false,
      codigo: "",
      error: "Error de escritura: revisa que todas las llaves '{' y '}' estén cerradas.",
    };
  }

  const parenAbiertos = (textoLimpio.match(/\(/g) || []).length;
  const parenCerrados = (textoLimpio.match(/\)/g) || []).length;
  if (parenAbiertos !== parenCerrados) {
    return {
      ok: false,
      codigo: "",
      error: "Error de escritura: revisa que todos los paréntesis '(' y ')' estén cerrados.",
    };
  }

  // Validación extra con pila para corchetes '[' y ']' y orden de cierre
  const pila = [];
  const pares = { ")": "(", "]": "[", "}": "{" };
  for (let i = 0; i < textoLimpio.length; i++) {
    const ch = textoLimpio[i];
    if (ch === "(" || ch === "[" || ch === "{") {
      pila.push(ch);
    } else if (ch === ")" || ch === "]" || ch === "}") {
      const ultimo = pila.pop();
      if (ultimo !== pares[ch]) {
        return {
          ok: false,
          codigo: "",
          error: `Error de balanceo: '${ch}' no coincide con su apertura.`,
        };
      }
    }
  }
  if (pila.length > 0) {
    return {
      ok: false,
      codigo: "",
      error: `Error de balanceo: quedó '${pila[pila.length - 1]}' sin cerrar.`,
    };
  }

  let code = textoLimpio;

  // 1. Quitar etiquetas de apertura y cierre de PHP
  code = code.replace(/<\?php/gi, "").replace(/\?>/g, "");

  // 2. Constantes: define("NOMBRE", valor) -> const NOMBRE = valor;
  code = code.replace(
    /define\s*\(\s*(['"])([A-Za-z_]\w*)\1\s*,\s*([^)]+)\)\s*;?/g,
    "const $2 = $3;"
  );

  // 3. array(...) -> [...]
  code = code.replace(/\barray\s*\(([\s\S]*?)\)/g, "[$1]");

  // 4. Constructor de clase en PHP -> constructor en JS
  code = code.replace(
    /\b(?:public|private|protected)?\s*function\s+__construct\s*\(/g,
    "constructor("
  );

  // 5. Métodos de clase con modificadores de acceso
  code = code.replace(
    /\b(?:public|private|protected)\s+function\s+([A-Za-z_]\w*)\s*\(/g,
    "$1("
  );

  // 6. $this->propiedad -> this.propiedad
  code = code.replace(/\$this->([A-Za-z_]\w*)/g, "this.$1");

  // 7. Variables normales: $variable -> variable
  code = code.replace(/\$([A-Za-z_]\w*)/g, "$1");

  // 8. Declaración de variables de primer nivel: "nombre = valor;" -> "let nombre = valor;"
  code = code.replace(
    /^([ \t]*)([a-z_][A-Za-z0-9_]*)\s*=\s*([^;]+);/gm,
    (match, indent, varName, expr) => {
      if (["let", "const", "var", "return", "case"].includes(varName)) {
        return match;
      }
      return `${indent}let ${varName} = ${expr};`;
    }
  );

  // 9. Ciclos for: asegurar "let" en el inicializador si no lo tiene
  code = code.replace(
    /\bfor\s*\(\s*(?!let\b|const\b|var\b)([A-Za-z_]\w*\s*=[^;]+;[^;]+;[^)]+)\)/g,
    "for (let $1)"
  );

  // 10. elseif -> else if
  code = code.replace(/\belseif\b/g, "else if");

  // 11. Concatenación con punto (.) fuera de números decimales -> +
  code = code.replace(/(\d)\s*\.\s*(\d)/g, "$1.__DECIMAL__$2");
  code = code.replace(/\s*\.\s*/g, " + ");
  code = code.replace(/\.__DECIMAL__/g, ".");

  // 12. Operadores de igualdad/desigualdad
  code = code.replace(/([^=!<>])={2}([^=])/g, "$1===$2");
  code = code.replace(/!={1}([^=])/g, "!==$1");

  // 13. Impresión echo ...; -> console.log(...);
  code = code.replace(/\becho\s+([^;]+);/g, "console.log($1);");

  // 14. Reglas adicionales: print ...; -> console.log(...);
  code = code.replace(/\bprint\s+([^;]+);/g, "console.log($1);");

  // 15. Reglas adicionales: catch (Exception $e) -> catch (e)
  code = code.replace(/\bcatch\s*\(\s*[A-Za-z_]\w*\s+([A-Za-z_]\w*)\s*\)/g, "catch ($1)");

  // 16. Reglas adicionales: constantes booleanas y null en minúsculas
  code = code.replace(/\b(TRUE|FALSE|NULL)\b/g, (m) => m.toLowerCase());

  return {
    ok: true,
    codigo: code.trim(),
    error: "",
  };
}