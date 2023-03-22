import Header from "../../components/Header";
import Nav from "../../components/Nav";

export default function Checklist() {
  return (
    <div>
      <Header />
      <Nav />

      <body>
        <h1 className="text-xl font-bold mx-2 mt-1 text-gray-700">檢查表系統</h1>
        <div className="bg-yellow-50 m-2 rounded-sm shadow-sm h-14 flex items-center">
          <div className="font-bold">
            選取檢查表
          </div>
          <div id="dropdown">
            科別
          </div>
          <div>

          </div>
          <div id="searchbar"  >
            <div className=" relative flex items-center">
              <input
                type="search"
                name="search"
                id="search"
                className=" p-2 pl-10 m-3 ml-10 border-2 rounded-xl shadow-sm w-80 h-8"
                placeholder="病歷號、病名、藥劑..."
              ></input>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                fill="gray"
                className="bi bi-search absolute top-1/2.5 left-14 "
                viewBox="0 0 16 16"
              >
                <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z" />
              </svg>
            </div>
          </div>
          <button>搜尋</button>
        </div>
        <div className="flex mx-4">
            <div className="w-1/3 bg-slate-400 mr-2">
                88
            </div>
            <div className="w-2/3 bg-slate-200">
                99
            </div>
        </div>
        
      </body>
    </div>
  );
}
