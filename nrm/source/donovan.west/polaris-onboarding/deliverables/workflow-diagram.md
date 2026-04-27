# Polaris Onboarding App Workflow

```mermaid
flowchart TD
    Start([User Visits App]) --> AuthCheck{Authenticated?}
    AuthCheck -- No --> Login[Redirect to OneLogin SSO]
    Login --> AuthCheck
    AuthCheck -- Yes --> AllowedCheck{User in<br/>Allowed Users?}
    AllowedCheck -- No --> Denied[Access Denied Page]
    AllowedCheck -- Yes --> NavBar[Main App — Nav Bar]

    NavBar --> RequestPage[📋 Request Access<br/>Route: /]
    NavBar --> HistoryPage[📜 Request History<br/>Route: /history]
    NavBar --> AdminPage[⚙️ Admin<br/>Route: /admin]

    %% Request Access Flow
    RequestPage --> FillForm[Fill Onboarding Form]
    FillForm --> FormFields["• First Name ✱<br/>• Last Name ✱<br/>• Email ✱<br/>• Phone ✱<br/>• Locations<br/>• Contract Company<br/>• Security Group ✱"]
    FormFields --> Submit[Click Submit Request]
    Submit --> Validate{Client-Side<br/>Validation OK?}
    Validate -- No --> ShowErrors[Show Field Errors]
    ShowErrors --> FillForm
    Validate -- Yes --> PostAPI["POST /api/v1/onboarding-requests"]
    PostAPI --> ServerValidate{Server-Side<br/>Validation OK?}
    ServerValidate -- No --> APIError[Show Error Alert]
    APIError --> FillForm
    ServerValidate -- Yes --> SaveDB[(Save to SQLite<br/>onboarding_requests)]
    SaveDB --> SendEmail[Send Email Notification]
    SendEmail --> EmailTo{"Environment?"}
    EmailTo -- Production --> HelpDesk["To: IT Help Desk<br/>CC: Group Approvers"]
    EmailTo -- Non-Prod --> Submitter["To: Submitter's Email<br/>CC: Group Approvers"]
    HelpDesk --> Success[✅ Success Snackbar<br/>Form Resets]
    Submitter --> Success
    Success --> NavBar

    %% History Flow
    HistoryPage --> LoadHistory["GET /api/v1/onboarding-requests"]
    LoadHistory --> DisplayTable[Display Requests Table]
    DisplayTable --> Search[Search / Filter Results]
    Search --> DisplayTable

    %% Admin Flow
    AdminPage --> AdminSections{Choose Section}
    AdminSections --> ManageUsers[Allowed Users]
    AdminSections --> ManageLocations[Locations]
    AdminSections --> ManageGroups[Security Groups]

    ManageUsers --> AddUser[Add User Email]
    ManageUsers --> RemoveUser[Remove User]

    ManageLocations --> AddLoc[Add Location]
    ManageLocations --> RemoveLoc[Remove Location]

    ManageGroups --> AddGroup[Create Security Group]
    ManageGroups --> ExpandGroup[Expand Group Accordion]
    ExpandGroup --> AddApprover[Add Approver Email]
    ExpandGroup --> RemoveApprover[Remove Approver]
    ManageGroups --> DeleteGroup[Delete Security Group]

    %% Styling
    classDef page fill:#1976d2,color:#fff,stroke:#1565c0
    classDef action fill:#388e3c,color:#fff,stroke:#2e7d32
    classDef error fill:#d32f2f,color:#fff,stroke:#c62828
    classDef db fill:#f57c00,color:#fff,stroke:#e65100
    classDef decision fill:#7b1fa2,color:#fff,stroke:#6a1b9a

    class RequestPage,HistoryPage,AdminPage page
    class Success,HelpDesk,Submitter action
    class Denied,ShowErrors,APIError error
    class SaveDB db
    class AuthCheck,AllowedCheck,Validate,ServerValidate,EmailTo decision
```
