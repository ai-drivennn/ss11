import http from 'node:http';

const CANCEL_DEADLINE_MINUTES = 30;
const STATUS_BOOKED = 'Đã đặt';
const STATUS_CANCELLED = 'Đã hủy';

const toTimestamp = (isoDateTime) => Date.parse(isoDateTime);
const minutesUntil = (from, to) => (toTimestamp(to) - toTimestamp(from)) / 60000;

const hasClash = (bookings, { room, date, start, end }) =>
  bookings.some((b) =>
    b.status === STATUS_BOOKED &&
    b.room === room &&
    b.date === date &&
    start < b.end &&
    b.start < end);

// now: hàm trả về thời điểm hiện tại, dạng 'YYYY-MM-DDTHH:MM'
export function createApp({ now }) {
  const bookings = [];

  return http.createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };

    if (req.method === 'GET' && req.url === '/bookings') {
      return send(200, bookings);
    }

    if (req.method === 'POST' && req.url === '/bookings') {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      const { room, date, start, end } = JSON.parse(raw);

      if (start >= end) {
        return send(400, { error: 'Giờ kết thúc phải sau giờ bắt đầu' });
      }
      if (`${date}T${start}` < now()) {
        return send(400, { error: 'Không thể đặt lịch trong quá khứ' });
      }
      if (hasClash(bookings, { room, date, start, end })) {
        return send(409, { error: 'Phòng đã có lịch trong giờ này' });
      }

      const booking = { id: bookings.length + 1, room, date, start, end, status: STATUS_BOOKED };
      bookings.push(booking);
      return send(201, booking);
    }

    const cancel = req.url.match(/^\/bookings\/(\d+)\/cancel$/);
    if (req.method === 'POST' && cancel) {
      const booking = bookings.find((b) => b.id === Number(cancel[1]));
      if (!booking) return send(404, { error: 'Không tìm thấy lịch' });
      if (booking.status === STATUS_CANCELLED) {
        return send(409, { error: 'Lịch này đã được hủy trước đó' });
      }

      const minutesLeft = minutesUntil(now(), `${booking.date}T${booking.start}`);
      if (minutesLeft < CANCEL_DEADLINE_MINUTES) {
        return send(400, { error: 'Chỉ được hủy lịch trước giờ bắt đầu ít nhất 30 phút' });
      }

      booking.status = STATUS_CANCELLED;
      return send(200, booking);
    }

    send(404, { error: 'Không có đường dẫn này' });
  });
}
