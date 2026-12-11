# SupplyChain Decision Ledger
**ContextCon · Best Auditability | Submission owner Akshay Kaushal**

A delayed supplier has 42 one-unit priority orders at risk. A qualified alternate has capacity for 60%. The planner needs two answers before reallocating demand. How many whole orders fit, and which shipping lane has the necessary quality release?

## One decision from source to review

| Step | Evidence a planner can inspect |
| --- | --- |
| Intake | Synthetic case EX-2418, supplier Northstar, 42 orders and a 12-day delay |
| Supplier risk | The live implementation searches a dedicated Meko datapack for an approved lane policy written by the reviewer agent |
| Impact | Floor of 42 × 0.60 gives 25 potentially covered orders, leaving 17 exposed |
| Policy and audit | Without lane evidence the policy asks for qualification. With the exact applicable reviewed memory it proposes 25 orders through EAST and retains the memory ID |
| Human review | The planner reviews or escalates the result and exports the audit record |

The four roles use deterministic rules. Repeated calculations can be inspected without paying for a model. Coverage assumes interchangeable one-unit orders. A real planning implementation would also need BOM, shipment arrival date, quality, reservation and calendar constraints.

## Data flow and persistence

The browser sends a fixture identifier and validated planning inputs to a loopback Node server. In live mode the server creates a Meko conversation, passes that conversation ID to context search, evaluates the returned approved memory, and writes the recommendation and four-step plan. It then fetches the conversation and checks whether Meko stored the same output. Successful audit JSON includes the memory ID when applicable, conversation ID, readback status and actual decision inputs. A service error ends the live run. The server keeps the Meko key out of the browser.

In practice mode the same planning logic runs against the selected inputs. The export records its mode and the absence of an external trace. Review status belongs to the running app and its export. Historical Meko turns preserve the original advisory recommendation.

## Release evidence

The recorded local Northstar run covered 25 of 42 orders at 60% alternate capacity. At 80%, the same case covered 33. The Eastwind case had no confirmed ship date, reached escalation, and exported its evidence. These are observed prototype outputs on synthetic inputs. Business savings, human explanation time and LLM token savings were not measured.

The official Linux x64 Meko release 1.20261210.0 matched its published SHA-256. The service could not open its required Unix socket in the build environment. Live Meko search, memory write and conversation readback therefore remain unverified for this release. The verification script requires a real Meko instance and writes its evidence only after all assertions pass. The included browser recording shows practice mode.

## Reproduction and rights

All case names, events, quantities and the example lane policy were written for the demo. The browser uses system fonts. FFmpeg and Flite produced the recording and narration. Meko is an external open-source component from Yugabyte. The published source includes its original project license and links to the upstream Meko release. The project has no employer or client data, logos, or external procurement connection.

[Official theme and checklist](https://www.hackerearth.com/lp/challenges/contextcon) · [Meko MCP reference](https://docs.mekodata.ai/reference/mcp-server/) · [Meko release](https://github.com/yugabyte/meko/releases/tag/meko-v1.20261210.0)
