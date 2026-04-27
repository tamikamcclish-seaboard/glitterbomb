# 3GTMS → OMS Integration Dashboard — Demo Transcript

This is the monitoring dashboard for our new load integration. KPI cards across the top, a live polling indicator, and a trend chart showing volume over the last day.

The errors table shows failures across both processing paths — you can immediately see whether it's a DB2 issue or a Fabric issue. Below that, recent loads with IDs, carriers, and timestamps.

Over on the Load Lookup page, you type a Load ID and get the full picture — both the Operational path to DB2 and the Analytics path to Fabric, side by side. If the load doesn't exist, you get a clear not-found message.

That's the full monitoring experience.

---

Implementation Overview

Four Azure Functions on a serverless stack replace the existing Informatica integrations. A Service Bus Topic fans out each load to two independent paths — Operational and Analytics — so a failure on one side never blocks the other. The code scaffolding and interfaces are built; we're waiting on XSD schemas from 3GTMS to wire in the real parsers and finish.

---

*End of transcript.*
