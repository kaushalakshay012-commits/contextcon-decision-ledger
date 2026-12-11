# SupplyChain Decision Ledger
ContextCon • Best Auditability • Akshay Kaushal

A planner can inspect a supplier exception, reuse an approved lane rule from Meko, and trace a recommendation through intake, risk, impact and policy review. The dataset is synthetic and each order represents one unit.

**Live Meko verification passed for all 10 synthetic decisions.** In the Northstar case, the supplier-risk agent first requested lane qualification. After a reviewer saved the lane rule in Meko, it retrieved that rule and proposed moving 25 of the 42 orders via EAST. The audit preserves the conversation ID and the matching memory receipt.

[Watch the 21-second live demo](https://raw.githubusercontent.com/kaushalakshay012-commits/contextcon-decision-ledger/main/demo/Decision-Ledger-Live.mp4) · [View the verification run](https://github.com/kaushalakshay012-commits/contextcon-decision-ledger/actions/runs/48808004791) · [Inspect the ten decision traces](evidence/verified.json)

The verification workflow installs a checksum-pinned Meko release on a fresh Linux runner. It creates a dedicated datapack, records a baseline decision, writes a reviewed learning through one agent and retrieves it through another, then reads ten decisions back from Meko. A successful run produces an evidence file. The source uses Node.js built-ins.

## Run the app

Requires Node.js 22.9 or later. Run `npm start` in the project folder and open http://127.0.0.1:4173. There are no runtime npm packages. The app binds to loopback, uses synthetic data, and supports Windows, Linux and macOS. For a practice run, choose an exception, review the order count and alternate capacity, and click **Run decision**. You can review, escalate and download the resulting JSON. The practice ledger is session-local.

## Connect Meko

For Meko Cloud, create a dedicated datapack, copy its UUID, and place your key and the datapack ID in a private local `.env` using the names in `.env.example`. Set `MEKO_MCP_URL=https://mcp.mekodata.ai/mcp`. For Meko Local on a supported Linux or macOS host, install the upstream release, start it and wait until its context engine is ready. Create a dedicated datapack named Ledger using `meko-cli create_datapack Ledger --json`. Use the returned datapack ID, get the local key with `meko token` in your own private terminal, and use the loopback endpoint from the example file. Restart the app after changing configuration.

With a new datapack, run the Northstar case. Review the lane restriction in the left panel and save it. Run the same case again. The risk agent searches for the reviewer’s saved learning. If it finds that exact rule, the recommendation identifies the EAST lane and includes the memory ID. View the conversation in Meko and compare its ID with the export. Human review and escalation are app-level annotations on the downloaded report.

## Verify and record

On a fresh dedicated datapack run `npm run verify:meko`. It performs real writes. Ten successful readbacks and a cross-agent memory match produce `evidence/verified.json`. A separate fresh datapack preserves the first-run comparison for video. The GitHub Actions workflow provisions both, verifies the release SHA-256 and produces a browser recording and audit export. It requires GitHub Actions, a Linux runner with Unix socket support, and repository permission to add the workflow. Public GitHub repositories can also use the manual workflow trigger on the default branch.

The [competition recording](https://raw.githubusercontent.com/kaushalakshay012-commits/contextcon-decision-ledger/main/demo/Decision-Ledger-Live.mp4) is the verified browser capture with synthesized English narration. The live case export is in [evidence/live-audit.json](evidence/live-audit.json).

## Sources

- [Meko quick start](https://docs.mekodata.ai/quick-start/)
- [Meko MCP reference](https://docs.mekodata.ai/reference/mcp-server/)
- [Pinned release](https://github.com/yugabyte/meko/releases/tag/meko-v1.20261210.0)
- [ContextCon challenge](https://www.hackerearth.com/lp/challenges/contextcon)

The submission owner is Akshay Kaushal. AI assisted with implementation, synthetic scenarios, verification scripts and narration.
