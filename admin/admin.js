const loginContainer =
document.getElementById("loginContainer");

const adminContainer =
document.getElementById("adminContainer");

const tableSorts = {
    users: "id",
    wishes: "id",
    jb_photos: "id",
    taiping_photos: "id"
};

document
.getElementById("resetLikes")
?.addEventListener("click", () => {

    if(
        !confirm(
            "Clear local likes cache?"
        )
    ){
        return;
    }

    localStorage.removeItem(
        "likedWishes"
    );

    localStorage.removeItem(
        "likedPhotos"
    );

    alert(
        "Likes cache cleared!"
    );

});

document
.getElementById("resetUsername")
?.addEventListener("click", () => {

    if(
        !confirm(
            "Clear saved username?"
        )
    ){
        return;
    }

    localStorage.removeItem(
        "username"
    );

    alert(
        "Username cleared!"
    );

});

window.addEventListener(
    "load",
    () => {

        const loggedIn =
        sessionStorage.getItem(
            "adminLoggedIn"
        );

        if(loggedIn === "true"){
            showAdmin();
        }
    }
);

window.addEventListener(
    "popstate",
    () => {

        const modal =
        document.getElementById(
            "photoModal"
        );

        if(
            modal.style.display ===
            "flex"
        ){
            closePhoto();
        }

    }
);

async function checkPassword(){

    const password =
    document
    .getElementById("passwordInput")
    .value
    .trim();

    const { data , error } =
    await supabaseClient
        .from("admin_passwords")
        .select("*")
        .single();

    if(error){
        alert("Password table error");
        return;
    }

    if(password === data.password){

        sessionStorage.setItem(
            "adminLoggedIn",
            "true"
        );

        showAdmin();

    }else{

        alert("Wrong Password");

    }
}

async function loadAllTables(){

    const users =
    await loadTable(
        "users",
        "usersTable",
        "usersSummary"
    );

    const wishes =
    await loadTable(
        "wishes",
        "wishesTable",
        "wishesSummary"
    );

    const jbPhotos =
    await loadTable(
        "jb_photos",
        "photosTable",
        "photosSummary"
    );

    const taipingPhotos =
    await loadTable(
        "taiping_photos",
        "taipingPhotosTable",
        "taipingPhotosSummary"
    );

    document.getElementById(
        "stats"
    ).innerHTML = `
        👤 Users: ${users}
        <br><br>
        💌 Wishes: ${wishes}
        <br><br>
        📸 JB Photos: ${jbPhotos}
        <br><br>
        🌲 Taiping Photos: ${taipingPhotos}
    `;
}

async function loadTable(
    tableName,
    tableDivId,
    summaryId
){

    const { data , error } =
    await supabaseClient
        .from(tableName)
        .select("*");

    if(data){
        applySort(data, tableName);
    }

    if(error){

        document.getElementById(
            tableDivId
        ).innerHTML = error.message;

        return 0;
    }

    document.getElementById(
        summaryId
    ).textContent =
    `${tableName} (${data.length})`;

    const tableData =
    data.map(row => ({
        ...row,
        _table: tableName
    }));

    document.getElementById(
        tableDivId
    ).innerHTML =
    createTable(tableData);

    return data.length;
}

function createTable(data){

    if(!data || data.length === 0){
        return "No Data";
    }

    const columns =
    Object.keys(data[0]);

    let html =
    `
    <div class="table-wrapper">
    <table>
    <tr>
    `;

    html += "<th>Select</th>";

    columns.forEach(col => {

        if( col === "name" ||
            col === "username" ||
            col === "uploader_name"
        ){

            let icon = "↕";
            const sortMode =
            tableSorts[data[0]._table];

            if(sortMode === "asc"){
                icon = "▲";
            }

            if(sortMode === "desc"){
                icon = "▼";
            }

            html += `
            <th>
                ${col}
                <span
                    class="sort-btn"
                    onclick="toggleSort('${data[0]._table}')"
                >
                    ${icon}
                </span>
            </th>
            `;

        }else{

            html += `<th>${col}</th>`;

        }

    });

    html += "</tr>";

    data.forEach(row => {

        html += "<tr>";

        html += `
        <td>
            <input
                type="checkbox"
                class="rowCheck"
                value="${row.id}"
                data-table="${row._table}"
            >
        </td>
        `;

        columns.forEach(col => {

            if(
                col === "image_url" &&
                row[col]
            ){

                html += `
                <td>
                    <button
                        onclick="openPhoto('${row[col]}')"
                    >
                        View Photo
                    </button>
                </td>
                `;

            }else{

                html += `
                <td>${row[col]}</td>
                `;

            }

        });

        html += "</tr>";

    });

    html += `
    </table>
    </div>
    `;

    return html;
}

async function deleteRow(
    id,
    tableName
){

    const confirmDelete =
    confirm(
        `Delete record ${id}?`
    );

    if(!confirmDelete){
        return;
    }

    const { error } =
    await supabaseClient
        .from(tableName)
        .delete()
        .eq("id", id);

    if(error){

        alert(
            "Delete failed: " +
            error.message
        );

        return;
    }

    alert("Deleted");

    loadAllTables();
}

async function deleteSelected(){

    const checkedRows =
    document.querySelectorAll(
        ".rowCheck:checked"
    );

    if(checkedRows.length === 0){

        alert("No rows selected");

        return;
    }

    if(
        !confirm(
            `Delete ${checkedRows.length} selected records?`
        )
    ){
        return;
    }

    for(const row of checkedRows){

        const id =
        row.value;

        const tableName =
        row.dataset.table;

        const { error } =
        await supabaseClient
            .from(tableName)
            .delete()
            .eq("id", id);

        if(error){

            console.error(error);

        }

    }

    alert(
        `${checkedRows.length} records deleted`
    );

    loadAllTables();
}

function applySort(data, tableName){

    const sortMode =
        tableSorts[tableName];

    let sortField;

    if(tableName === "users"){
        sortField = "username";
    }
    else if(tableName === "wishes"){
        sortField = "name";
    }
    else if(
        tableName === "jb_photos" ||
        tableName === "taiping_photos"
    ){
        sortField = "uploader_name";
    }

    if(sortMode === "asc"){

        data.sort((a,b)=>
            String(a[sortField] || "")
            .localeCompare(
                String(b[sortField] || ""),
                "zh-Hans"
            )
        );

    }
    else if(sortMode === "desc"){

        data.sort((a,b)=>
            String(b[sortField] || "")
            .localeCompare(
                String(a[sortField] || ""),
                "zh-Hans"
            )
        );

    }
    else{

        data.sort((a,b)=>a.id-b.id);

    }

}


function toggleSort(tableName){

    const current =
        tableSorts[tableName];

    if(current === "id"){

        tableSorts[tableName] = "asc";

    }
    else if(current === "asc"){

        tableSorts[tableName] = "desc";

    }
    else{

        tableSorts[tableName] = "id";

    }

    loadAllTables();

}

function openPhoto(url){

    const modal =
    document.getElementById(
        "photoModal"
    );

    document.getElementById(
        "modalImage"
    ).src = url;

    modal.style.display =
    "flex";

    history.pushState(
        { photoOpen:true },
        ""
    );

}

function closePhoto(){

    document.getElementById(
        "photoModal"
    ).style.display =
    "none";

}

document.addEventListener(
    "click",
    e => {

        if(
            e.target.id === "closePhoto"
        ){
            closePhoto();
        }

    }
);

async function switchPhotoTable(tableName){

    const { error } =
    await supabaseClient
        .from("settings")
        .update({
            photo_table: tableName
        })
        .eq("id",1);

    if(error){
        alert(error.message);
        return;
    }

    await loadCurrentAlbum();

}

async function loadCurrentAlbum(){

    const { data } =
    await supabaseClient
        .from("settings")
        .select("photo_table")
        .eq("id",1)
        .single();

    if(!data) return;

    const toggle =
        document.getElementById(
            "photoToggle"
        );

    toggle.checked =
        data.photo_table ===
        "taiping_photos";

}

async function showAdmin(){

    loginContainer.style.display =
    "none";

    adminContainer.style.display =
    "block";

    await loadCurrentAlbum();

    await loadAllTables();

}

async function togglePhotoAlbum(){

    const toggle =
        document.getElementById(
            "photoToggle"
        );

    const tableName =
        toggle.checked
        ? "taiping_photos"
        : "jb_photos";

    await switchPhotoTable(
        tableName
    );

}