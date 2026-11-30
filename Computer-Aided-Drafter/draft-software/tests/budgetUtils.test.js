//Test for budgetUtils.js
import { describe, it, expect } from "vitest";
import { getRemainingBudget } from "../src/budgetUtils.js";

describe("Budget Tracking System", () => {
    it("Returns starting budget when no players are drafted", () => {

        const settings = {
            teams: [
                { startingBudget: 200000000 }
            ]
        };

        const teamPicks = [
            [null],
            [null]
        ];

        expect(getRemainingBudget(0, settings, teamPicks))
            .toBe(200000000);
    });

    it("Deducts player salary from the team's budget", () => {

        const settings = {
            teams: [
                { startingBudget: 200000000 }
            ]
        };

        const teamPicks = [
            [{ salary: 35000000 }],
            [null]
        ];

        expect(getRemainingBudget(0, settings, teamPicks))
            .toBe(165000000);
    });

});