import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { BookOpenCheck, CalendarClock } from "lucide-react";
import { toggleRecordBookPopup } from "../store/slices/popUpSlice";
import { recordBookBorrow } from "../store/slices/borrowSlice";
import Modal from "./Modal";
import Button from "../components/ui/Button";

const RecordBookPopup = ({ bookId }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const close = () => dispatch(toggleRecordBookPopup());

  const handleRecordBook = (e) => {
    e.preventDefault();
    if (!bookId) return;
    dispatch(recordBookBorrow(bookId));
    dispatch(toggleRecordBookPopup());
  };

  return (
    <Modal
      title="Borrow Book"
      subtitle="Confirm the details below"
      icon={<BookOpenCheck className="h-6 w-6" />}
      onClose={close}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={close}>Cancel</Button>
          <Button type="submit" form="borrow-form">Confirm Borrow</Button>
        </>
      }
    >
      <form id="borrow-form" onSubmit={handleRecordBook} className="space-y-4">
        <div>
          <p className="field-label">Borrowing as</p>
          <div className="flex items-center gap-3 rounded-xl border-[1.5px] border-line bg-cream px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-strong" aria-hidden="true">
              <span className="text-sm font-semibold text-white">{user?.name?.charAt(0).toUpperCase() || "?"}</span>
            </div>
            <div className="min-w-0">
              <p className="m-0 truncate text-sm font-semibold text-ink">{user?.name || "Unknown"}</p>
              <p className="m-0 truncate text-xs text-ink-soft">{user?.email || "No email"}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3 rounded-xl border border-orange-200 bg-brand-tint px-4 py-3 text-brand-strong">
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="m-0 text-sm font-semibold">Due date is 7 days from today.</p>
            <p className="m-0 mt-0.5 text-xs">Late returns may incur a fine.</p>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default RecordBookPopup;
