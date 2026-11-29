
import React, { useState, useEffect } from "react";
import Timer from "./Timer";
import Spotify from "./Spotify.jsx";
import ExcelUpload from "./ExcelUpload";
import PlayerLookup from "./PlayerLookup";
import BudgetDisplay from "./BudgetDisplay.jsx";
import SetupScreen from "./SetupScreen.jsx";

// Code to do snake draft order, if an odd round it goes left to right, if an even round it goes right to left
function findNextSnakePick(picks) {
    for (let round = 0; round < picks.length; round++) {
        const teamCount = picks[round].length;

        if (round % 2 === 0) {
            for (let team = 0; team < teamCount; team++) {
                if (picks[round][team] === null) {
                    return round * teamCount + team;
                }
            }
        } else {
            for (let team = teamCount - 1; team >= 0; team--) {
                if (picks[round][team] === null) {
                    return round * teamCount + team;
                }
            }
        }
    }

    return -1; // The draft is full.
}

function App() {
    const [settings, setSettings] = useState(null);
    const [draftHistory, setDraftHistory] = useState([]);
    const [teamPicks, setTeamPicks] = useState([]);

    const [timerStopSignal, setTimerStopSignal] = useState(0);
    const [timerStartSignal, setTimerStartSignal] = useState(0);
    const [timerResetSignal, setTimerResetSignal] = useState(0);

    const [currentInputIndex, setCurrentInputIndex] = useState(0);
    const [focusSignal, setFocusSignal] = useState(0);

    const [autoStartTimer, setAutoStartTimer] = useState(true);

    // Money adjustment state
    const [teamMoneyAdjustments, setTeamMoneyAdjustments] = useState([]);
    const [moneyAmount, setMoneyAmount] = useState("");

    // Controls which team's money controls are visible
    const [activeBudgetTeam, setActiveBudgetTeam] = useState(null);

    useEffect(() => {
        console.log("ACTUAL DRAFT HISTORY:", draftHistory);
        console.log("HISTORY COUNT:", draftHistory.length);
    }, [draftHistory]);

    // Start a new draft using the setup screen settings.
    function startDraft(newSettings) {
        setSettings(newSettings);

        const emptyPicks = Array.from(
            { length: newSettings.rounds },
            () => Array(newSettings.teams.length).fill(null)
        );

        setTeamPicks(emptyPicks);
        setDraftHistory([]);

        // Reset money adjustments for a new draft.
        setTeamMoneyAdjustments([]);
        setMoneyAmount("");
        setActiveBudgetTeam(null);

        setCurrentInputIndex(0);
        setFocusSignal((current) => current + 1);

        setTimerStopSignal(0);
        setTimerStartSignal(0);
    }

    // Calculation for a team's remaining budget.
    function getRemainingBudget(teamIndex) {
        const startingBudget = Number(
            settings.teams[teamIndex].startingBudget
        );

        let totalSpent = 0;

        for (const round of teamPicks) {
            const player = round[teamIndex];

            if (player !== null) {
                totalSpent += Number(player.salary);
            }
        }

        return (
            startingBudget -
            totalSpent +
            (teamMoneyAdjustments[teamIndex] || 0)
        );
    }

    // Add money to a team's currently displayed budget.
    function addMoneyToTeam(teamIndex) {
        const amount = Number(moneyAmount);

        if (
            moneyAmount.trim() === "" ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            return;
        }

        setTeamMoneyAdjustments((previous) => {
            const updated = [...previous];

            updated[teamIndex] =
                (updated[teamIndex] || 0) + amount;

            return updated;
        });

        // Clear the amount and hide BOTH the input and button.
        setMoneyAmount("");
        setActiveBudgetTeam(null);
    }

    // Select a player and automatically move to the next empty input.
    function selectPlayer(roundIndex, teamIndex, player) {
        if (!player) return;

        // Checks a team's budget to see if they can afford the player.
        const playerSalary = Number(player.salary);
        const remainingBudget = getRemainingBudget(teamIndex);

        if (
            player.salary == null ||
            String(player.salary).trim() === "" ||
            !Number.isFinite(playerSalary) ||
            playerSalary < 0
        ) {
            return "Invalid player salary.";
        }

        if (playerSalary > remainingBudget) {
            return "Insufficient funds. Choose another player.";
        }

        // Checks if the player has already been drafted.
        for (const round of teamPicks) {
            for (const pick of round) {
                if (pick && pick.player_id === player.player_id) {
                    return "This player has already been drafted.";
                }
            }
        }

        const updatedPicks = teamPicks.map((round) => [...round]);
        updatedPicks[roundIndex][teamIndex] = player;

        // Remember previous draft table, round, and team.
        setDraftHistory((history) => [
            ...history,
            {
                previousPicks: teamPicks.map((round) => [...round]),
                roundIndex,
                teamIndex
            }
        ]);

        setTeamPicks(updatedPicks);

        // Stop the timer after a successful player selection.
        setTimerStopSignal((current) => current + 1);

        // Find the next empty input in the snake draft.
        const nextIndex = findNextSnakePick(updatedPicks);
        setCurrentInputIndex(nextIndex);

        if (nextIndex !== -1) {
            setFocusSignal((current) => current + 1);
            setTimerResetSignal((current) => current + 1);

            if (autoStartTimer) {
                setTimerStartSignal((current) => current + 1);
            }
        }
    }

    // Undo the most recent player selection.
    function undoDraft() {
        if (draftHistory.length === 0) return;

        const lastAction = draftHistory[draftHistory.length - 1];

        setTeamPicks(lastAction.previousPicks);

        setDraftHistory((history) =>
            history.slice(0, -1)
        );

        // Return to the exact input where the player was selected.
        const previousIndex =
            lastAction.roundIndex * settings.teams.length +
            lastAction.teamIndex;

        setCurrentInputIndex(previousIndex);
        setFocusSignal((current) => current + 1);

        // Stop and reset the timer.
        setTimerStopSignal((current) => current + 1);
        setTimerResetSignal((current) => current + 1);
    }

    // Return to the setup screen.
    function returnToSetup() {
        setSettings(null);
        setTeamPicks([]);
        setDraftHistory([]);
        setTeamMoneyAdjustments([]);
        setMoneyAmount("");
        setActiveBudgetTeam(null);

        setCurrentInputIndex(0);
        setFocusSignal(0);

        setTimerStopSignal(0);
        setTimerStartSignal(0);
    }

    // Show setup screen before the draft begins.
    if (settings === null) {
        return <SetupScreen onStart={startDraft} />;
    }

    return (
        <div
            className="top"
            style={{
                padding: "20px",
                fontFamily: "sans-serif",
                boxSizing: "border-box",
                width: "100%"
            }}
        >
            {/* Header and controls */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto 1fr",
                    alignItems: "center",
                    marginBottom: "20px",
                    width: "100%"
                }}
            >
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        justifySelf: "start"
                    }}
                >
                    <Timer
                        initialDurationMs={settings.timerDurationMs}
                        stopSignal={timerStopSignal}
                        startSignal={timerStartSignal}
                        resetSignal={timerResetSignal}
                    />

                    <div
                        className="topButtons"
                        style={{
                            display: "flex",
                            gap: "10px",
                            flexWrap: "wrap"
                        }}
                    >
                        <label className="timer-setting">
                            <input
                                type="checkbox"
                                checked={autoStartTimer}
                                onChange={(e) =>
                                    setAutoStartTimer(e.target.checked)
                                }
                            />
                            Auto-start timer
                        </label>

                        <button
                            onClick={undoDraft}
                            disabled={draftHistory.length === 0}
                        >
                            Undo
                        </button>

                        <button onClick={returnToSetup}>
                            Return to Set Up
                        </button>
                                {/*
                        <div id="spotify">
                            <Spotify />
                        </div>
                        */}
                    </div>
                </div>

                <div
                    id="headerGroup"
                    style={{
                        textAlign: "center",
                        justifySelf: "center"
                    }}
                >
                    <h1 style={{ margin: "0 0 5px 0" }}>
                        CAD! (Computer-Aided Drafting!)
                    </h1>

                    <h3
                        style={{
                            margin: 0,
                            color: "#666",
                            fontWeight: "normal"
                        }}
                    >
                        The Ultimate Computer-Aided Drafting Tool
                    </h3>
                </div>
            </div>

            {/* Excel upload */}
            <div
                className="inputBar"
                style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "40px 0"
                }}
            >
                <ExcelUpload />
            </div>

            {/* Draft table */}
            <div
                className="table"
                id="table"
                style={{
                    marginTop: "20px",
                    overflowX: "auto"
                }}
            >
                <table
                    border="1"
                    cellPadding="10"
                    style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        textAlign: "center"
                    }}
                >
                    <thead>
                        <tr style={{ backgroundColor: "#eaeaea" }}>
                            <th>Round</th>

                            {settings.teams.map((team, teamIndex) => (
                                <th key={team.id || teamIndex}>
                                    {/* Clickable team name */}
                                    <div
                                        onClick={() => {
                                            if (activeBudgetTeam === teamIndex) {
                                                setActiveBudgetTeam(null);
                                            } else {
                                                setActiveBudgetTeam(teamIndex);
                                            }

                                            setMoneyAmount("");
                                        }}
                                        style={{
                                            cursor: "pointer",
                                            fontWeight: "bold"
                                        }}
                                    >
                                        {team.name}
                                    </div>

                                    <BudgetDisplay
                                        budget={getRemainingBudget(teamIndex)}
                                    />

                                    {/* Both controls appear together and disappear together */}
                                    {activeBudgetTeam === teamIndex && (
                                        <div style={{ marginTop: "8px" }}>
                                            <input
                                                type="number"
                                                min="0.01"
                                                step="any"
                                                placeholder="Amount to add"
                                                value={moneyAmount}
                                                onChange={(e) =>
                                                    setMoneyAmount(e.target.value)
                                                }
                                                style={{
                                                    width: "120px",
                                                    padding: "6px"
                                                }}
                                            />

                                            <button
                                                onClick={() =>
                                                    addMoneyToTeam(teamIndex)
                                                }
                                                disabled={
                                                    moneyAmount.trim() === "" ||
                                                    !Number.isFinite(Number(moneyAmount)) ||
                                                    Number(moneyAmount) <= 0
                                                }
                                                style={{ marginLeft: "5px" }}
                                            >
                                                Add Money
                                            </button>
                                        </div>
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>

                    <tbody>
                        {teamPicks.map((round, roundIndex) => (
                            <tr key={roundIndex}>
                                <td>{roundIndex + 1}</td>

                                {round.map((player, teamIndex) => {
                                    const inputIndex =
                                        roundIndex * settings.teams.length +
                                        teamIndex;

                                    const isCurrentInput =
                                        currentInputIndex === inputIndex;

                                    return (
                                        <td
                                            key={
                                                settings.teams[teamIndex].id ||
                                                teamIndex
                                            }
                                            className={
                                                isCurrentInput
                                                    ? "active-pick"
                                                    : ""
                                            }
                                        >
                                            <PlayerLookup
                                                player={player}
                                                focusSignal={
                                                    isCurrentInput
                                                        ? focusSignal
                                                        : 0
                                                }
                                                onPlayerSelect={(selectedPlayer) =>
                                                    selectPlayer(
                                                        roundIndex,
                                                        teamIndex,
                                                        selectedPlayer
                                                    )
                                                }
                                            />
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default App;
