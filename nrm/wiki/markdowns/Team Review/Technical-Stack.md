# Technical Stack – High-Level Glossary (Diagram + Team Notes)

> High-level descriptions of items shown in the technical stack diagram.  
> Includes one team-provided clarification: **Polaris, and one team-added persistence concept: **Translytical**.

---
![Technical Stack Diagram](TechnicalStack.png)
---


## Front (Mobile First)

- **Mobile First**: Design approach where experiences are optimized for mobile screens first, then expanded for larger devices.
- **ReactJS**: Library for building interactive web user interfaces.
- **Power App Canvas**: Low-code app style with a visual canvas for building screens and forms.
- **Power App Web**: Web-delivered low-code business app experience.
- **Polaris Workshop (Palantir)**: Palantir environment for building and delivering user-facing experiences.
- **Polaris Code Repo (Palantir)**: Palantir repository concept for managing code/assets used in Polaris solutions.

**Languages / Formats**
- **TypeScript**: Typed JavaScript used to improve maintainability.
- **JavaScript**: Primary language used for web and many services.
- **HTML**: Markup for structuring web content.
- **JSON**: Standard data interchange format used in APIs/config.

---

## Back

**Interfaces**
- **API – GraphQL**: API style where consumers request specific fields they need.
- **API – REST**: Resource-based API style using standard HTTP verbs.

**Technologies**
- **.NET Core**: Cross-platform framework/runtime for backend services and APIs.
- **Node.js**: JavaScript runtime commonly used for backend services and APIs.
- **Polaris Code Repo (Palantir)**: Repository concept for Polaris backend code/assets.
- **Power App Connectors**: Reusable connectors enabling Power Apps to integrate with APIs and systems.

**Languages / Formats**
- **TypeScript**
- **JavaScript**
- **C#**: Language commonly used with .NET.
- **JSON**

---

## Persistence

**Data Characteristics / Concepts**
- **Transactional**: Operational data optimized for correctness and frequent updates.
- **Analytical**: Data optimized for analysis, reporting, and read-heavy workloads.
- **Translytical** *(team term)*: Combination of **transactional + analytical** data characteristics.
- **Historical**: Data retained over time for trend/audit/longitudinal analysis.
- **Data Lake**: Storage pattern for holding raw-to-curated data sets.

**Technologies**
- **SQL Server**: Relational database platform.
- **SQL Database (Fabric)**: SQL database capability in Microsoft Fabric.
- **Warehouse (Fabric)**: Fabric analytical warehouse concept.
- **Lakehouse (Fabric)**: Fabric lakehouse concept combining lake storage with structured querying.
- **Ontology (Polaris / Palantir)**: Semantic model defining entities, relationships, and business meaning.

---

## Integration

**Capabilities**
- **Pipelines**: Orchestrated workflows for data processing and coordination.
- **Event Systems**: Publish/subscribe or event-driven integration approach.
- **Data Movement**: Transfer of data between systems (batch/stream/file-based).

**Technologies**
- **Pipeline Builder (Polaris / Palantir)**: Tooling for building/orchestrating pipelines in Polaris.
- **Python**: Common language for automation, transformation, and integration tasks.
- **FileStream (Polaris / Palantir)**: File-oriented movement/processing mechanism in Polaris.
- **Eventhouse (Fabric)**: Event-native analytics store concept in Fabric.
- **Eventhub (Fabric)**: Event ingestion/brokering concept in Fabric.

---

## Analytics

**Capabilities**
- **BI**: Business Intelligence for reporting and analysis.
- **Machine Learning**: Modeling to predict/classify/recommend based on data.

**Technologies**
- **Python**
- **Azure ML**: Managed service for building, training, and deploying ML models.
- **Polaris ML (Palantir)**: ML capabilities within the Polaris (Palantir) ecosystem.

---

## Visualization

**Capabilities**
- **Reporting**: Structured, repeatable outputs for business/operations.
- **Dashboards**: Interactive KPI and metric views.

**Technologies**
- **Polaris Workshop (Palantir)**
- **Power BI**
- **Tableau**
- **HTML**

---

## Platforms

- **Azure AI Foundry**
- **Azure SWA**
- **Azure Service Host**
- **Azure Fabric**
- **Power Platform**
- **Polaris (Palantir codename)**

---

## Tools / Services

- **AI Agent / Code Assist (GitHub Copilot)**
- **Azure Key Vault**
- **Azure Logic Apps**
- **Azure API Management**
- **Azure Functions**
- **Azure DevOps**
- **Azure Monitor**
- **UI Path**
- **SonicCloud**
- **Snyk**

---

## Legend (as shown)

- Platform
- Tools / Service
- Key Concept
- Capability
- Technology
- Fully Documented Guidance
- Partial Documented Guidance
