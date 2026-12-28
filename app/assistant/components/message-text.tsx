import { Fragment } from "react"
import { parseBlocks, splitBold } from "@/lib/assistant"

function Inline({ text }: { text: string }) {
  return (
    <>
      {splitBold(text).map((part, i) =>
        part.bold ? (
          <strong key={i} className="font-semibold text-foreground">
            {part.text}
          </strong>
        ) : (
          <Fragment key={i}>{part.text}</Fragment>
        ),
      )}
    </>
  )
}

// Texto da resposta com o markdown mínimo de lib/assistant (sem HTML cru).
export function MessageText({ text }: { text: string }) {
  const blocks = parseBlocks(text)
  return (
    <div className="space-y-3 break-words text-[15px] leading-relaxed">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "h":
            return (
              <p key={i} className="font-semibold text-foreground">
                <Inline text={block.text} />
              </p>
            )
          case "ul":
          case "ol": {
            const List = block.type
            return (
              <List key={i} className={block.type === "ul" ? "list-disc space-y-1 pl-5" : "list-decimal space-y-1 pl-5"}>
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Inline text={item} />
                  </li>
                ))}
              </List>
            )
          }
          case "table":
            return (
              <div key={i} className="overflow-x-auto">
                <table className="w-full text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      {block.header.map((cell, j) => (
                        <th key={j} className="py-1.5 pr-4 font-medium">
                          <Inline text={cell} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, j) => (
                      <tr key={j} className="border-b border-border/60 last:border-0">
                        {row.map((cell, k) => (
                          <td key={k} className="py-1.5 pr-4">
                            <Inline text={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          default:
            return (
              <p key={i} className="whitespace-pre-line">
                <Inline text={block.text} />
              </p>
            )
        }
      })}
    </div>
  )
}
