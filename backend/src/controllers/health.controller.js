export async function healthCheck(req, res) {
    return res.status(200).json({
        success: true,
        message: "Vouchr backend is running",
    });
}
