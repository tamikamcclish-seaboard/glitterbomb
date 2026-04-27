import { useState } from 'react';
import { SearchBar } from './components/SearchBar';
import { NLSearchBar } from './components/NLSearchBar';
import { UserList } from './components/UserList';
import { UserDetail } from './components/UserDetail';
import { GroupList } from './components/GroupList';
import { GroupDetail } from './components/GroupDetail';
import { ComputerList } from './components/ComputerList';
import { ComputerDetail } from './components/ComputerDetail';
import { CollapsibleSection } from './components/CollapsibleSection';
import { ExportModal } from './components/ExportModal';
import type { ExportOptions } from './components/ExportModal';
import { searchUsers, searchGroups, searchComputers, nlSearch, getUserDetail, getGroupDetail, getComputerDetail } from './api';
import { exportResultsToExcel } from './exportToExcel';
import type { UserSummary, GroupSummary, ComputerSummary } from './types';

export default function App() {
  const [userResults, setUserResults] = useState<UserSummary[]>([]);
  const [groupResults, setGroupResults] = useState<GroupSummary[]>([]);
  const [computerResults, setComputerResults] = useState<ComputerSummary[]>([]);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [selectedComputer, setSelectedComputer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [nlLoading, setNlLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [nlDescription, setNlDescription] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  const clearResults = () => {
    setSelectedUser(null);
    setSelectedGroup(null);
    setSelectedComputer(null);
    setSearched(true);
    setNlDescription(null);
  };

  const handleSearch = async (query: string) => {
    setLoading(true);
    setError(null);
    clearResults();
    try {
      const [users, groups, computers] = await Promise.all([
        searchUsers(query),
        searchGroups(query),
        searchComputers(query),
      ]);
      setUserResults(users);
      setGroupResults(groups);
      setComputerResults(computers);
    } catch {
      setError('Failed to search. Check that the server is running.');
      setUserResults([]);
      setGroupResults([]);
      setComputerResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleNLSearch = async (query: string) => {
    setNlLoading(true);
    setError(null);
    clearResults();
    try {
      const result = await nlSearch(query);
      setUserResults(result.users);
      setGroupResults(result.groups);
      setNlDescription(result.description);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to process query';
      setError(message);
      setUserResults([]);
      setGroupResults([]);
    } finally {
      setNlLoading(false);
    }
  };

  const handleBack = () => {
    setSelectedUser(null);
    setSelectedGroup(null);
    setSelectedComputer(null);
  };

  const handleExport = async (options: ExportOptions) => {
    setExportLoading(true);
    try {
      const hasDetailFields =
        options.userFields.length > 0 ||
        options.groupFields.length > 0 ||
        options.computerFields.length > 0;

      let userDetails, groupDetails, computerDetails;

      if (hasDetailFields) {
        const [ud, gd, cd] = await Promise.all([
          options.userFields.length > 0
            ? Promise.all(userResults.map((u) => getUserDetail(u.samAccountName)))
            : Promise.resolve(undefined),
          options.groupFields.length > 0
            ? Promise.all(groupResults.map((g) => getGroupDetail(g.distinguishedName)))
            : Promise.resolve(undefined),
          options.computerFields.length > 0
            ? Promise.all(computerResults.map((c) => getComputerDetail(c.name)))
            : Promise.resolve(undefined),
        ]);
        userDetails = ud;
        groupDetails = gd;
        computerDetails = cd;
      }

      exportResultsToExcel({
        users: userResults,
        groups: groupResults,
        computers: computerResults,
        userDetails,
        groupDetails,
        computerDetails,
        userFields: options.userFields,
        groupFields: options.groupFields,
        computerFields: options.computerFields,
      });
      setShowExportModal(false);
    } catch {
      setError('Failed to fetch detail data for export.');
    } finally {
      setExportLoading(false);
    }
  };

  const isLoading = loading || nlLoading;
  const hasResults = userResults.length > 0 || groupResults.length > 0 || computerResults.length > 0;
  const typesWithResults = [userResults.length > 0, groupResults.length > 0, computerResults.length > 0].filter(Boolean).length;
  const onlyOneType = typesWithResults === 1;

  return (
    <div className="app">
      <header className="app-header">
        <h1>AD Explorer</h1>
        <p>Search and view Active Directory users, groups, and servers</p>
      </header>

      <main className="app-main">
        {selectedUser ? (
          <UserDetail samAccountName={selectedUser} onBack={handleBack} />
        ) : selectedGroup ? (
          <GroupDetail distinguishedName={selectedGroup} onBack={handleBack} />
        ) : selectedComputer ? (
          <ComputerDetail computerName={selectedComputer} onBack={handleBack} />
        ) : (
          <>
            <SearchBar onSearch={handleSearch} loading={isLoading} />
            {/* <NLSearchBar onSearch={handleNLSearch} loading={isLoading} /> */}
            {error && <div className="error-message">{error}</div>}
            {isLoading && <div className="loading">{nlLoading ? 'Interpreting your query...' : 'Searching...'}</div>}
            {!isLoading && nlDescription && (
              <div className="nl-description">{nlDescription}</div>
            )}
            {!isLoading && hasResults && (
              <div className="export-bar">
                <button
                  className="export-btn"
                  onClick={() => setShowExportModal(true)}
                >
                  ⬇ Download to Excel
                </button>
              </div>
            )}
            {!isLoading && searched && !hasResults && !error && (
              <div className="no-results">No results found</div>
            )}
            {!isLoading && userResults.length > 0 && (
              <CollapsibleSection title="Users" count={userResults.length} defaultExpanded={onlyOneType}>
                <UserList users={userResults} onSelect={setSelectedUser} />
              </CollapsibleSection>
            )}
            {!isLoading && groupResults.length > 0 && (
              <CollapsibleSection title="Groups" count={groupResults.length} defaultExpanded={onlyOneType}>
                <GroupList groups={groupResults} onSelect={setSelectedGroup} />
              </CollapsibleSection>
            )}
            {!isLoading && computerResults.length > 0 && (
              <CollapsibleSection title="Servers" count={computerResults.length} defaultExpanded={onlyOneType}>
                <ComputerList computers={computerResults} onSelect={setSelectedComputer} />
              </CollapsibleSection>
            )}
          </>
        )}
      </main>

      {showExportModal && (
        <ExportModal
          hasUsers={userResults.length > 0}
          hasGroups={groupResults.length > 0}
          hasComputers={computerResults.length > 0}
          onExport={handleExport}
          onCancel={() => setShowExportModal(false)}
          loading={exportLoading}
        />
      )}
    </div>
  );
}
