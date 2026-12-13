/**
 * Các trạng thái giả lập bổ sung chỉ dùng trên trang thử (Workbench) khi bật công tắc trạng thái.
 * Không thay thế `devSnapshot.json` (dữ liệu chụp thật từ Sheet DEV).
 */
export const MOCK_STATES = {
  cellBudgetBlocked: {
    title: 'Tệp đã vượt trần ngân sách ô',
    description: 'Tệp hiện có 512.400 ô lưới (trần đang đặt: 500.000 ô). ShinCRM tạm dừng nạp dữ liệu để tránh hết thời gian xử lý.',
    hint: 'Mở sheet đứng đầu bảng, xóa hẳn các hàng/cột trống thừa ở cuối lưới, rồi bấm Thử lại. Hoặc nới trần trong Cài đặt › Hệ thống.',
    table: {
      columns: ['Sheet', 'Hàng', 'Cột', 'Số ô'],
      rows: [
        ['Activity', '24.500', '16', '392.000'],
        ['Customer', '3.800', '24', '91.200'],
        ['Log', '3.200', '9', '28.800'],
        ['Category', '40', '10', '400']
      ]
    }
  },

  notices: [
    {
      key: 'viewStale:',
      level: 'warning',
      title: 'Sheet !Theo dõi chưa cập nhật',
      lines: ['Dữ liệu vừa thay đổi nhưng chế độ Tự động làm mới sheet quản trị đang tắt.'],
      hint: 'Bấm Làm mới để vẽ lại sheet đang mở.',
      dismissible: false,
      actions: [{ label: 'Làm mới', action: 'renderActiveViewSheet', value: '' }]
    },
    {
      key: 'extension:',
      level: 'info',
      title: 'Thiếu Extension — đang tự dò, chậm hơn',
      lines: ['Không thấy ShinCRM Extension trên trình duyệt này. Sidebar vẫn dùng được bình thường qua nhịp dò tự động.'],
      dismissible: false,
      actions: []
    },
    {
      key: 'server:log_trace_on:',
      level: 'error',
      title: 'Đang bật ghi log chi tiết (all)',
      lines: ['Sheet Log có thể chứa dữ liệu khách nguyên văn. Hãy tắt sau khi kiểm tra xong, nhất là trước khi chia sẻ tệp.'],
      dismissible: true,
      actions: [{ label: 'Mở Cài đặt', action: 'openSettings', value: 'system' }]
    }
  ],

  dialogs: {
    unsaved: {
      title: 'Có thay đổi chưa lưu',
      message: 'Phát hiện thay đổi chưa lưu. Bạn muốn làm gì trước khi tiếp tục?',
      lines: ['Các ô đã thay đổi đang được tô viền xanh trên biểu mẫu để bạn đối chiếu.'],
      actions: [
        { label: 'Lưu thay đổi', value: 'save', variant: 'primary' },
        { label: 'Hủy bỏ thay đổi', value: 'discard', variant: 'danger' },
        { label: 'Tiếp tục sửa', value: 'cancel', variant: 'default' }
      ]
    },
    conflict: {
      title: '2 ô vừa được sửa trên Sheet',
      message: 'Trong lúc bạn sửa biểu mẫu, các ô này đã bị đổi trên Sheet nên chưa lưu gì. Chọn giá trị muốn giữ:',
      lines: [
        'Điện thoại: trên Sheet là "0912888999", bạn đang nhập "0912000111" (lần trước thấy: "0912345678")',
        'Tỉnh thành: trên Sheet là "Hải Phòng", bạn đang nhập "Hà Nội" (lần trước thấy: "(trống)")'
      ],
      details: ['Mã bản ghi: CUS-000012', 'Kiểm tra xung đột thực hiện tại WriteGate phía GAS.'],
      actions: [
        { label: 'Lưu giá trị bạn đang nhập, thay giá trị trên Sheet', value: 'mine', variant: 'primary' },
        { label: 'Dùng giá trị trên Sheet, bỏ giá trị bạn đang nhập', value: 'sheet', variant: 'default' },
        { label: 'Quay lại form, chưa lưu gì', value: 'cancel', variant: 'default' }
      ]
    }
  },

  undoDelete: {
    count: 2,
    seconds: 4
  },

  deletedCustomerFallback: {
    id: 'CUS-999999',
    companyName: 'Công ty TNHH Mẫu Đã Xóa Mềm',
    taxNumber: '0109998887',
    contactPerson: 'Nguyễn Văn Cũ',
    phone: '0900000001',
    note: 'Khách đã xóa mềm trên Sheet để kiểm tra khóa nút Sửa.',
    recordStatus: 'deleted'
  }
};
