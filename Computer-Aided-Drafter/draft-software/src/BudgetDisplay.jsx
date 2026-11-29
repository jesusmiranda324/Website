function BudgetDisplay({ budget = 150000000 }) {
    return ( 
        <span
            style={{
                fontSize: "13px",
                color: "#29926b", 
                fontWeight: "500"
            }}
        >
            ${budget.toLocaleString()}
        </span>
    );
}

export default BudgetDisplay;