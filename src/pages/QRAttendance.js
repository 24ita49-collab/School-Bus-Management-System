import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";

function QRAttendance() {
    const navigate = useNavigate();
    useEffect(() => {
        navigate("/driver/dashboard");
    }, [navigate]);
    return null;
}

export default QRAttendance;

