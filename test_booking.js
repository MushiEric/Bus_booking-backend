async function testBooking() {
  try {
    const response = await fetch('http://localhost:8000/api/bookings/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        tripId: 8,
        selectedSeats: ["07"],
        boardingStationId: 4,
        droppingStationId: 19,
        contactPhone: "717730625",
        paymentMethod: "Mobile Money"
      })
    });

    const data = await response.json();
    console.log('✅ Booking Response:');
    console.log(JSON.stringify(data, null, 2));
    
    // Check for the fields Flutter expects
    const booking = data.data.booking;
    console.log('\n🔍 Flutter Integration Check:');
    console.log('boardingStationId:', booking.boardingStationId, typeof booking.boardingStationId);
    console.log('droppingStationId:', booking.droppingStationId, typeof booking.droppingStationId);
    console.log('selectedSeats:', booking.selectedSeats, Array.isArray(booking.selectedSeats));
    console.log('id:', booking.id, typeof booking.id);
    console.log('tripId:', booking.tripId, typeof booking.tripId);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testBooking();