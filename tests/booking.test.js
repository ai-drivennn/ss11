import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helper.js';

test('đặt chồng giờ cùng phòng bị từ chối, lịch cũ còn nguyên', async (t) => {
  const app = await startApp(t);
  assert.equal((await app.book('2030-01-16', '09:00', '10:00')).status, 201);
  assert.equal((await app.book('2030-01-16', '09:30', '10:30')).status, 409);
  assert.equal((await app.list()).length, 1);
});

test('hai lịch liền kề được nhận', async (t) => {
  const app = await startApp(t);
  assert.equal((await app.book('2030-01-16', '09:00', '10:00')).status, 201);
  assert.equal((await app.book('2030-01-16', '10:00', '11:00')).status, 201);
});

test('không cho đặt lịch khi giờ kết thúc không sau giờ bắt đầu', async (t) => {
  const app = await startApp(t);
  assert.equal((await app.book('2030-01-16', '10:00', '10:00')).status, 400);
  assert.equal((await app.book('2030-01-16', '11:00', '10:00')).status, 400);
  assert.equal((await app.list()).length, 0);
});

test('không cho đặt lịch trong quá khứ so với thời điểm hiện tại', async (t) => {
  const app = await startApp(t, '2030-01-15T10:00');
  assert.equal((await app.book('2030-01-15', '09:00', '10:00')).status, 400);
  assert.equal((await app.book('2030-01-14', '14:00', '15:00')).status, 400);
  assert.equal((await app.list()).length, 0);
});

test('hủy lịch trước giờ bắt đầu ít nhất 30 phút thì thành công và cho phép đặt lại khung giờ đó', async (t) => {
  const app = await startApp(t, '2030-01-16T08:30');
  const created = await app.book('2030-01-16', '09:00', '10:00');
  assert.equal(created.status, 201);

  const cancelled = await app.cancel(created.body.id);
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.status, 'Đã hủy');

  const rebooked = await app.book('2030-01-16', '09:00', '10:00');
  assert.equal(rebooked.status, 201);
});

test('không cho hủy lịch nếu còn ít hơn 30 phút trước giờ bắt đầu', async (t) => {
  const app = await startApp(t, '2030-01-16T08:31');
  const created = await app.book('2030-01-16', '09:00', '10:00');
  assert.equal(created.status, 201);

  const cancelled = await app.cancel(created.body.id);
  assert.equal(cancelled.status, 400);
  assert.equal((await app.list())[0].status, 'Đã đặt');
});

test('không cho hủy lại lịch đã hủy trước đó', async (t) => {
  const app = await startApp(t, '2030-01-15T10:00');
  const created = await app.book('2030-01-16', '09:00', '10:00');
  assert.equal((await app.cancel(created.body.id)).status, 200);
  assert.equal((await app.cancel(created.body.id)).status, 409);
});
