// Pasta do repositório da API, para o E2E e a pilha local: DESTINNE_API_DIR ou
// a pasta irmã. `dominio-api` é o nome antigo, de quem clonou antes da troca.
import { existsSync } from "node:fs"
import path from "node:path"

const siblings = ["../destinne-api", "../dominio-api"].map((dir) => path.resolve(process.cwd(), dir))

export const API_DIR = process.env.DESTINNE_API_DIR ?? siblings.find((dir) => existsSync(dir)) ?? siblings[0]
