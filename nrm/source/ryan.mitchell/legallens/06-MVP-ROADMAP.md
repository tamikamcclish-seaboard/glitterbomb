<?xml version="1.0" encoding="UTF-8"?>
<OfficeApp xmlns="http://schemas.microsoft.com/office/appforoffice/1.1"
           xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
           xmlns:bt="http://schemas.microsoft.com/office/officeappbasictypes/1.0"
           xmlns:ov="http://schemas.microsoft.com/office/taskpaneappversionoverrides"
           xsi:type="TaskPaneApp">

  <!-- Basic Identity -->
  <Id>a1b2c3d4-e5f6-7890-abcd-ef1234567890</Id>
  <Version>0.1.0</Version>
  <ProviderName>Seaboard Labs</ProviderName>
  <DefaultLocale>en-US</DefaultLocale>
  <DisplayName DefaultValue="LegalLens"/>
  <Description DefaultValue="AI-powered contract and document review for enterprise legal counsel"/>
  
  <!-- Support URLs -->
  <SupportUrl DefaultValue="https://legallens.seaboard.com/support"/>
  
  <!-- App Domains (for auth redirects) -->
  <AppDomains>
    <AppDomain>https://legallens.azurewebsites.net</AppDomain>
    <AppDomain>https://login.microsoftonline.com</AppDomain>
  </AppDomains>

  <!-- Hosts: Word only -->
  <Hosts>
    <Host Name="Document"/>
  </Hosts>

  <!-- Requirements -->
  <Requirements>
    <Sets>
      <Set Name="WordApi" MinVersion="1.4"/>
    </Sets>
  </Requirements>

  <!-- Default Settings (fallback) -->
  <DefaultSettings>
    <SourceLocation DefaultValue="https://localhost:3000/taskpane.html"/>
  </DefaultSettings>

  <!-- Permissions -->
  <Permissions>ReadWriteDocument</Permissions>

  <!-- Version Overrides for modern add-in features -->
  <VersionOverrides xmlns="http://schemas.microsoft.com/office/taskpaneappversionoverrides" xsi:type="VersionOverridesV1_0">
    <Hosts>
      <Host xsi:type="Document">
        <DesktopFormFactor>
          
          <!-- Function File for commands -->
          <FunctionFile resid="Functions.Url"/>

          <!-- Extension Point: PrimaryCommandSurface (Ribbon) -->
          <ExtensionPoint xsi:type="PrimaryCommandSurface">
            <OfficeTab id="TabHome">
              <Group id="LegalLensGroup">
                <Label resid="GroupLabel"/>
                <Icon>
                  <bt:Image size="16" resid="Icon.16x16"/>
                  <bt:Image size="32" resid="Icon.32x32"/>
                  <bt:Image size="80" resid="Icon.80x80"/>
                </Icon>
                
                <!-- Analyze Document Button -->
                <Control xsi:type="Button" id="AnalyzeButton">
                  <Label resid="AnalyzeButton.Label"/>
                  <Supertip>
                    <Title resid="AnalyzeButton.Label"/>
                    <Description resid="AnalyzeButton.Tooltip"/>
                  </Supertip>
                  <Icon>
                    <bt:Image size="16" resid="Analyze.16x16"/>
                    <bt:Image size="32" resid="Analyze.32x32"/>
                    <bt:Image size="80" resid="Analyze.80x80"/>
                  </Icon>
                  <Action xsi:type="ShowTaskpane">
                    <TaskpaneId>LegalLensTaskpane</TaskpaneId>
                    <SourceLocation resid="Taskpane.Url"/>
                  </Action>
                </Control>

                <!-- Compare Versions Button -->
                <Control xsi:type="Button" id="CompareButton">
                  <Label resid="CompareButton.Label"/>
                  <Supertip>
                    <Title resid="CompareButton.Label"/>
                    <Description resid="CompareButton.Tooltip"/>
                  </Supertip>
                  <Icon>
                    <bt:Image size="16" resid="Compare.16x16"/>
                    <bt:Image size="32" resid="Compare.32x32"/>
                    <bt:Image size="80" resid="Compare.80x80"/>
                  </Icon>
                  <Action xsi:type="ExecuteFunction">
                    <FunctionName>openCompare</FunctionName>
                  </Action>
                </Control>

                <!-- Clause Library Button -->
                <Control xsi:type="Button" id="LibraryButton">
                  <Label resid="LibraryButton.Label"/>
                  <Supertip>
                    <Title resid="LibraryButton.Label"/>
                    <Description resid="LibraryButton.Tooltip"/>
                  </Supertip>
                  <Icon>
                    <bt:Image size="16" resid="Library.16x16"/>
                    <bt:Image size="32" resid="Library.32x32"/>
                    <bt:Image size="80" resid="Library.80x80"/>
                  </Icon>
                  <Action xsi:type="ExecuteFunction">
                    <FunctionName>openLibrary</FunctionName>
                  </Action>
                </Control>

              </Group>
            </OfficeTab>
          </ExtensionPoint>

        </DesktopFormFactor>
      </Host>
    </Hosts>

    <!-- Resources -->
    <Resources>
      <bt:Images>
        <bt:Image id="Icon.16x16" DefaultValue="https://localhost:3000/assets/icon-16.png"/>
        <bt:Image id="Icon.32x32" DefaultValue="https://localhost:3000/assets/icon-32.png"/>
        <bt:Image id="Icon.80x80" DefaultValue="https://localhost:3000/assets/icon-80.png"/>
        <bt:Image id="Analyze.16x16" DefaultValue="https://localhost:3000/assets/analyze-16.png"/>
        <bt:Image id="Analyze.32x32" DefaultValue="https://localhost:3000/assets/analyze-32.png"/>
        <bt:Image id="Analyze.80x80" DefaultValue="https://localhost:3000/assets/analyze-80.png"/>
        <bt:Image id="Compare.16x16" DefaultValue="https://localhost:3000/assets/compare-16.png"/>
        <bt:Image id="Compare.32x32" DefaultValue="https://localhost:3000/assets/compare-32.png"/>
        <bt:Image id="Compare.80x80" DefaultValue="https://localhost:3000/assets/compare-80.png"/>
        <bt:Image id="Library.16x16" DefaultValue="https://localhost:3000/assets/library-16.png"/>
        <bt:Image id="Library.32x32" DefaultValue="https://localhost:3000/assets/library-32.png"/>
        <bt:Image id="Library.80x80" DefaultValue="https://localhost:3000/assets/library-80.png"/>
      </bt:Images>
      <bt:Urls>
        <bt:Url id="Functions.Url" DefaultValue="https://localhost:3000/commands.html"/>
        <bt:Url id="Taskpane.Url" DefaultValue="https://localhost:3000/taskpane.html"/>
      </bt:Urls>
      <bt:ShortStrings>
        <bt:String id="GroupLabel" DefaultValue="LegalLens"/>
        <bt:String id="AnalyzeButton.Label" DefaultValue="Analyze"/>
        <bt:String id="CompareButton.Label" DefaultValue="Compare"/>
        <bt:String id="LibraryButton.Label" DefaultValue="Library"/>
      </bt:ShortStrings>
      <bt:LongStrings>
        <bt:String id="AnalyzeButton.Tooltip" DefaultValue="Analyze document for legal risks and clause deviations"/>
        <bt:String id="CompareButton.Tooltip" DefaultValue="Compare document versions and detect changes"/>
        <bt:String id="LibraryButton.Tooltip" DefaultValue="Browse clause library and playbooks"/>
      </bt:LongStrings>
    </Resources>

  </VersionOverrides>

</OfficeApp>
