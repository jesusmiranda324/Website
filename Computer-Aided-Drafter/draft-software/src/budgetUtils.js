// Calculates a team's remaining budget after drafting players
export function getRemainingBudget(teamIndex, settings, teamPicks) {
    const startingBudget = Number(settings.teams[teamIndex].startingBudget);
    let totalSpent = 0;

    for (const round of teamPicks) {
        const player = round[teamIndex];

        if (player !== null) {
            totalSpent += Number(player.salary);
        } 
    }
    return startingBudget - totalSpent;
}